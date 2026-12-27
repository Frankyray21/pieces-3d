// Artefacts claude.ai : une page 3D autonome par foreuse (artefacts-3d/), code, modèle et noms des pièces en un seul fichier.
// LIENS=<fichier.json> ({ id: adresse }) : adresses des artefacts déjà créés, pour le menu « Autres foreuses » (privées : hors du dépôt).
// Usage : node scripts/build-artefacts-3d.mjs [<id> ...]   (sans id : toutes) → dist-artefacts-3d/<id>.html
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'vite';
import { sansCopieDePublic } from '../vite.config.js';
import FOREUSES from '../artefacts-3d/foreuses.mjs';

const RACINE = resolve(import.meta.dirname, '..');
const lire = (f) => readFileSync(resolve(RACINE, f), 'utf8');

/** Nom lisible : sans renvoi entre parenthèses ; une ligne tout en capitales passe en minuscules. */
function propre(nom) {
  const n = nom.replace(/\s*\([^)]*\)/g, '').trim() || nom;
  return /[a-zà-ÿ]/.test(n) ? n : n[0] + n.slice(1).replace(/[A-ZÀ-Þ]+/g, (mot, i, tout) => (/\d/.test(tout.slice(i).match(/^\S+/)[0]) || /[\d-]$/.test(tout.slice(0, i)) ? mot : mot.toLowerCase()));
}

/** Noms des pièces : { assemblage: { repère: nom } }, français quand la ligne renvoie à un assemblage traduit. */
function nomsDe(id, { noms, vues }) {
  const data = (e) => JSON.parse(lire(`public/equipment/${e}/data.json`)).assemblies;
  const assemblies = { ...(/6200/.test(id) ? data('cubex-mri-5200') : {}), ...data(id) }; // la 6200 reprend des feuilles de la 5200
  const out = {};
  for (const [asm, a] of Object.entries(assemblies)) {
    const lignes = Object.fromEntries((a.items || a.parts || []).map(([ref, , , nom, plus]) => [ref, propre(assemblies[plus?.link]?.titleFr || nom || '')]));
    if (vues.some(([v]) => v === asm)) Object.assign(lignes, noms['*']); // « * » : toutes les vues publiées
    Object.assign(lignes, noms[asm]);
    out[asm] = lignes;
  }
  out._titres = Object.fromEntries(Object.entries(assemblies).map(([k, a]) => [k, a.titleFr]));
  return out;
}

const LIENS = process.env.LIENS ? JSON.parse(readFileSync(process.env.LIENS, 'utf8')) : {};
const voulus = process.argv.slice(2);
mkdirSync(resolve(RACINE, 'dist-artefacts-3d'), { recursive: true });
for (const [id, fiche] of Object.entries(FOREUSES)) {
  if (voulus.length && !voulus.includes(id)) continue;
  const autres = Object.entries(FOREUSES).filter(([k]) => k === id || LIENS[k]).map(([k, f]) => ({ nom: f.nom, lien: LIENS[k], ici: k === id, note: f.note[4], reelle: !!f.numero }));
  const { noms, ...publique } = { ...fiche, id };
  const donnees = { name: 'foreuse', enforce: 'pre',
    resolveId: (s) => (s === 'virtual:foreuse' ? '\0foreuse' : null),
    load: (s) => (s === '\0foreuse' ? `export { default as builders, refonte } from ${JSON.stringify(resolve(RACINE, 'src/refonte', id, 'index.js'))};
export const fiche = ${JSON.stringify(publique)}, noms = ${JSON.stringify(nomsDe(id, fiche))}, autres = ${JSON.stringify(autres)};
export { MECANISMES } from ${JSON.stringify(resolve(RACINE, 'artefacts-3d/meca/liste.js'))};` : null) };
  const r = await build({ root: RACINE, configFile: false, logLevel: 'error', publicDir: false, plugins: [donnees, sansCopieDePublic],
    build: { write: false, modulePreload: false, rollupOptions: { input: resolve(RACINE, 'artefacts-3d/page.js'), output: { format: 'es', inlineDynamicImports: true } } } });
  const js = r.output.filter((o) => o.type === 'chunk');
  if (js.length !== 1) throw new Error(`${id} : ${js.length} morceaux de code au lieu d'un`);
  const code = js[0].code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3C!--');
  const page = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>${fiche.nom} en 3D</title>
<meta name="claude:search" content="Modèle 3D interactif de la foreuse ${fiche.nom} (${fiche.type}). On tourne autour de la machine, on zoome, on écarte ses ensembles, on la coupe et on touche une pièce pour lire son nom et l'isoler. Mode Systèmes : circuits d'huile, d'eau, d'air et d'électricité en couleur. Mode Mécanismes : vues intérieures animées (pompes, moteurs, mandrin, vérins, treuil). Bouton Animer et vitesse. Note de réalisme du modèle : ${fiche.note[4]} sur 100. Fond gris de studio, machine réaliste, barre d'outils sombre. Autres noms : visionneuse 3D, vue éclatée, maquette numérique.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&family=IBM+Plex+Sans:wght@400;600&display=swap">
<style>${lire('artefacts-3d/page.css')}</style></head><body>
${lire('artefacts-3d/page.html').replace('<h1></h1><p id="type"></p>', () => `<h1>${fiche.nom}</h1><p id="type">${fiche.type}</p>`)}
<script type="module">${code}</script>
</body></html>
`;
  writeFileSync(resolve(RACINE, 'dist-artefacts-3d', `${id}.html`), page);
  console.log(`${id} : ${(page.length / 1024).toFixed(0)} Ko`);
}
