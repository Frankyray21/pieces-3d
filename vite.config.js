import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SECTEURS } from './src/data/vitrine.js';
import { unites } from './src/data/registre.js';

// Numéro de version du site : nombre de commits de la branche construite. Il augmente de lui-même
// à chaque déploiement sur main (le workflow récupère tout l'historique).
function version() {
  try { return execSync('git rev-list --count HEAD', { encoding: 'utf8' }).trim(); } catch { return '0'; }
}
function dateVersion() {
  try { return execSync('git log -1 --format=%cs', { encoding: 'utf8' }).trim(); } catch { return ''; }
}

// Hors ligne : écrit dist/sw.js (source src/hors-ligne/service-worker.js) avec la liste des fichiers gardés sur
// l'appareil : la page, son code, ses styles et ses polices, la liste des équipements et, pour CHAQUE équipement de la
// liste (machines, outils, formulaires, matériel : tout s'ouvre sous terre), son image, ses données (.json), les images de
// sa prise en main et son modèle 3D (.glb, .bin ; rien pour un modèle refait à neuf, src/refonte : il est dans le code).
// Écrit aussi dist/manuels.json : ce qui se garde sur demande, un manuel à la fois (src/hors-ligne/manuels.js), soit
// les pages de chaque équipement et les maillages du modèle CAO (21 Mo) : { machines: { <id>: { pages, octets, dossiers:
// { pages: « P001.webp:<empreinte> P002.webp:… » } } } }.
const FEUILLES = ['carte-forage-dd', 'fiche-inspection-dd'];
function horsLigne(numero) {
  const RACINE = import.meta.dirname;
  const empreinte = (contenu) => createHash('sha256').update(contenu).digest('hex').slice(0, 12);
  const remplacer = (texte, jeton, valeur) => {
    if (!texte.includes(jeton)) throw new Error(`service-worker.js : ${jeton} introuvable`);
    return texte.replace(jeton, () => valeur);
  };
  const dossier = (d, filtre) => (existsSync(resolve(RACINE, 'public', d))
    ? readdirSync(resolve(RACINE, 'public', d), { withFileTypes: true }).filter((f) => f.isFile() && filtre.test(f.name)).map((f) => `${d}/${f.name}`)
    : []);
  let noms = [];
  return {
    name: 'catalogue-hors-ligne',
    apply: 'build',
    enforce: 'post', // après l'écriture de la page (vite:build-html)
    generateBundle(_, bundle) {
      // polices : woff2 des plages latines seulement (texte français) ; .woff = repli des navigateurs sans woff2,
      // qui n'ont pas non plus de service worker
      noms = Object.values(bundle).map((f) => f.fileName)
        .filter((n) => /\.(js|css)$/.test(n) || n === 'index.html' || /-latin-.*\.woff2$/.test(n));
    },
    // Empreintes lues sur les fichiers écrits (d'autres greffons retouchent le code après generateBundle).
    writeBundle({ dir }) {
      const liste = noms.map((n) => [n, empreinte(readFileSync(resolve(dir, n)))]);
      const tous = JSON.parse(readFileSync(resolve(RACINE, 'public/equipment/index.json'), 'utf8')).equipment;
      // Machines de la vitrine (SECTEURS) et unités réelles du registre (entrées de l'index qui portent « unite »,
      // src/data/registre.js) : elles ont en plus l'image de leur carte (vitrine.webp). Les applis emportent la même
      // liste (scripts/apk-www.mjs et desktop-www.mjs la lisent).
      const enVitrine = new Set([...SECTEURS.flatMap((s) => s.ids), ...unites(tous).map((e) => e.id)]);
      const publics = ['equipment/index.json'];
      const machines = {};
      for (const { id } of tous) {
        const refaite = existsSync(resolve(RACINE, 'src/refonte', id, 'index.js'));
        publics.push(
          ...dossier(`equipment/${id}`, refaite ? /(\.json|^thumbnail\.webp)$/ : /(\.json|\.glb|^thumbnail\.webp)$/),
          ...(enVitrine.has(id) ? dossier(`equipment/${id}`, /^vitrine\.webp$/) : []),
          ...dossier(`equipment/${id}/prise-en-main`, /\.webp$/),
          ...(refaite ? [] : dossier(`equipment/${id}/stl`, /\.bin$/)),
          // feuille imprimée (carte de travail, fiche d'inspection) : ses pages sont l'objet montré en 3D
          ...(FEUILLES.includes(id) ? dossier(`equipment/${id}/pages`, /\.webp$/) : []),
        );
        const m = { pages: 0, octets: 0, dossiers: {} };
        for (const d of FEUILLES.includes(id) ? [] : ['pages', 'utilisation', 'cao']) {
          const fichiers = dossier(`equipment/${id}/${d}`, d === 'cao' ? /\.bin$/ : /\.(webp|jpg)$/).sort().map((p) => {
            const contenu = readFileSync(resolve(RACINE, 'public', p));
            m.octets += contenu.length;
            return `${basename(p)}:${empreinte(contenu).slice(0, 8)}`;
          });
          if (d !== 'cao') m.pages += fichiers.length;
          if (fichiers.length) m.dossiers[d] = fichiers.join(' ');
        }
        if (m.octets) machines[id] = m;
      }
      for (const p of new Set(publics)) liste.push([p, empreinte(readFileSync(resolve(RACINE, 'public', p)))]);
      const manuels = JSON.stringify({ machines });
      writeFileSync(resolve(dir, 'manuels.json'), manuels);
      liste.push(['manuels.json', empreinte(manuels)]);
      const manquants = liste.filter(([p]) => !existsSync(resolve(dir, p))).map(([p]) => p);
      if (manquants.length) throw new Error(`hors ligne : fichiers absents de dist/ : ${manquants.join(', ')}`);
      liste.sort((a, b) => a[0].localeCompare(b[0]));
      let source = readFileSync(resolve(RACINE, 'src/hors-ligne/service-worker.js'), 'utf8');
      source = remplacer(source, '__VERSION_SW__', JSON.stringify(numero));
      source = remplacer(source, '__EMPREINTE_SW__', JSON.stringify(empreinte(JSON.stringify(liste))));
      source = remplacer(source, '__FICHIERS_SW__', `[\n${liste.map((x) => `  ${JSON.stringify(x)},`).join('\n')}\n]`);
      writeFileSync(resolve(dir, 'sw.js'), source);
    },
  };
}

// Fichiers lus sur le disque par les modèles dans Node seulement (scripts de contrôle) : « new URL(`…/public/${url}`,
// import.meta.url) ». Vite y voyait des ressources de la page et copiait tout public/ une seconde fois dans
// dist/assets : 460 Mo publiés pour rien (un site GitHub Pages est limité à 1 Go). Leur adresse lui est masquée.
export const sansCopieDePublic = {
  name: 'sans-copie-de-public',
  apply: 'build',
  enforce: 'pre', // avant le greffon de Vite qui cherche ces adresses
  transform(code, id) {
    if (!/\/src\/models\/.*\.m?js$/.test(id) || !code.includes('/public/')) return null;
    return { code: code.replace(/(new URL\(`[^`]*\/public\/[^`]*`,\s*)import\.meta\.url\)/g, '$1String(import.meta.url))'), map: null };
  },
};

// Machines et outils refaits à neuf (src/refonte/<id>/) : la page n'affiche plus leur ancien modèle (src/data/modeles.js).
// Dans la version construite, un module vide prend sa place, au lieu d'un morceau de code gardé pour rien sur tous les
// appareils. Le serveur de développement garde les anciens (« ?ancien » compare), et les autres pages qui se servent d'un
// ancien modèle le gardent aussi.
export const sansModelesRemplaces = {
  name: 'sans-modeles-remplaces',
  apply: 'build',
  enforce: 'pre',
  resolveId(source, importeur) {
    const id = /(?:^|\/)models\/([^/]+)\/index\.js$/.exec(source)?.[1];
    if (!id || !/\/src\/data\/modeles\.js$/.test(importeur || '')) return null;
    return existsSync(resolve(import.meta.dirname, 'src/refonte', id, 'index.js')) ? '\0modele-remplace' : null;
  },
  load: (id) => (id === '\0modele-remplace' ? { code: 'export default {};', syntheticNamedExports: true } : null),
};

// Liste des vues 3D de chaque équipement (src/data/vues-3d.js), écrite dans la page : le catalogue, la recherche et la
// liste des assemblages les annoncent sans charger le code des modèles, un morceau par machine (src/data/modeles.js).
export const vues3d = {
  name: 'vues-3d',
  apply: 'build',
  enforce: 'pre',
  async load(fichier) {
    if (!/\/src\/data\/vues-3d\.js$/.test(fichier)) return null;
    const vues = {};
    for (const dossier of ['models', 'refonte']) {
      for (const id of readdirSync(resolve(import.meta.dirname, 'src', dossier))) {
        const index = resolve(import.meta.dirname, 'src', dossier, id, 'index.js');
        if (id.startsWith('_') || !existsSync(index)) continue;
        const { default: b } = await import(pathToFileURL(index).href);
        vues[id] = Object.keys(b || {}).filter((k) => b[k] && k !== 'preload' && k !== 'liberer');
      }
    }
    return `export default ${JSON.stringify(vues)};`;
  },
};

// Page en un seul fichier (scripts/build-artifact.mjs) : UNE_PAGE=1, tout le code dans le même morceau.
const UNE_PAGE = !!process.env.UNE_PAGE;
/** Nom d'un morceau de code : celui de la machine ou de l'outil (dossier de src/refonte ou src/models), sinon du module. */
const nomMorceau = ({ facadeModuleId, moduleIds, name }) => {
  const machine = (id) => /\/src\/(?:refonte|models)\/([^/_][^/]*)\/index\.js$/.exec(id || '')?.[1];
  const de = machine(facadeModuleId) || moduleIds.map(machine).find(Boolean);
  return `assets/${de ? `modele-${de}` : name.replace(/^_+/, '').replace(/^index$/, 'commun')}-[hash].js`;
};

export default defineConfig({
  base: './',
  define: {
    __VERSION__: JSON.stringify(version()),
    __VERSION_DATE__: JSON.stringify(dateVersion()),
  },
  server: { host: true, port: 5173 },
  plugins: [vues3d, sansModelesRemplaces, sansCopieDePublic, horsLigne(version())],
  build: {
    chunkSizeWarningLimit: 1500,
    modulePreload: false,
    rollupOptions: { output: UNE_PAGE ? { inlineDynamicImports: true } : { chunkFileNames: nomMorceau } },
  },
});
