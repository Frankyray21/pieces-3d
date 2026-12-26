// Écrit la page du relevé des clés mixtes (public/equipment/cles-mixtes/pages/P001.webp) : tableau des cotes publiées
// et section du manche calculée, lues dans le modèle (src/refonte/cles-mixtes/forme.js), pour que la page et la 3D
// disent la même chose. La page HTML est écrite d'abord ; l'image en est une capture de 2 200 × 1 700 px.
// Usage : node tools/cles_mixtes_fiche.mjs <page.html> [image.png]   (PW = chemin de Playwright s'il n'est pas trouvé)
import { writeFileSync } from 'node:fs';
import { COTES, GRANDEURS, cotes } from '../src/refonte/cles-mixtes/forme.js';
import { OPTIONS, playwright } from '../scripts/outils/place.mjs';

const [page, image] = process.argv.slice(2);
if (!page) { console.error('usage : node tools/cles_mixtes_fiche.mjs <page.html> [image.png]'); process.exit(1); }
const fr = (v, n) => (n === undefined ? String(v) : v.toFixed(n)).replace('.', ',');
const NOTES = {
  '5/16': 'Poids publié identique à celui de la 1/4 po (0,06 lb, arrondi au centième de livre)',
  '9/16': "Épaisseur d'œil publiée (0,35 po) inférieure à celle de la 1/2 po (0,36 po)",
  '1 1/4': 'Épaisseur de tête à fourche publiée (0,48 po) inférieure à celle de la 1 1/8 po (0,50 po)',
};
const lignes = GRANDEURS.map((g) => {
  const [pn, L, W, T, Wb, Tb, lb] = COTES[g], c = cotes(g);
  return `<tr><td>${g.replace(' po', '')} po</td><td>${pn}</td><td>${fr(L)} po</td><td>${fr(W)} po</td><td>${fr(T)} po</td><td>${fr(Wb)} po</td><td>${fr(Tb)} po</td><td>${fr(lb)} lb</td><td>${fr(c.ms, 1)} × ${fr(c.ts, 1)} mm</td><td class="n">${NOTES[g] || 'Publiées'}</td></tr>`;
}).join('\n');
writeFileSync(page, `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Clés mixtes : cotes retenues</title>
<style>
body { margin: 0; width: 2200px; height: 1700px; background: #fff; color: #14181d; font: 25px/1.4 'DejaVu Sans', Arial, sans-serif; }
main { padding: 48px 62px; }
h1 { font-size: 46px; margin: 0 0 10px; } p { margin: 18px 0; }
table { border-collapse: collapse; width: 100%; font-size: 23px; margin-top: 18px; }
td, th { border: 1.5px solid #2b3138; padding: 8px 9px; text-align: center; } th { background: #e8ebee; line-height: 1.2; }
.n { font-size: 19px; text-align: left; width: 610px; line-height: 1.25; } .s { font-size: 20px; color: #333b44; }
</style><main>
<h1>Clés mixtes 12 pans, 1/4 à 1 1/4 po — cotes retenues</h1>
<p>Clés Gray Tools 12 pans SAE à œil incliné de 15°, fini chrome miroir (n° 3108 à 3140). Cotes et poids du tableau du fabricant, tels que publiés.</p>
<table><tr><th>Grandeur</th><th>N° de<br>catalogue</th><th>Longueur<br>hors tout</th><th>Largeur<br>de la fourche</th><th>Épaisseur<br>de la fourche</th><th>Largeur<br>de l'œil</th><th>Épaisseur<br>de l'œil</th><th>Poids</th><th>Manche<br>(calculé)</th><th>Provenance</th></tr>
${lignes}</table>
<p><b>Méthode.</b> Chaque clé a sa propre forme, calculée de ses cotes : fourche et 12 pans à la grandeur nominale (jeu de +0,4 %), têtes aux largeurs et aux épaisseurs publiées, œil incliné de 15°, longueur hors tout du tableau. La section du manche, non publiée, est calculée pour que la masse (acier, 7,85 g/cm³) égale le poids publié.</p>
<p><b>Limites.</b> Supposés, faute de source : fourche tournée de 15°, cols et congés, gouttière du manche et son épaisseur (0,42 fois la largeur). Aucun marquage : aucune source ne le montre. Les poids sont arrondis au centième de livre, ce qui pèse sur le manche des petites grandeurs.</p>
<p class="s">Source des cotes : page produit de Gray Tools « 12 Point SAE Combination Wrenches – 15° Offset – Mirror Chrome Finish », relevée par recherche web (la page n'a pas pu être ouverte directement) ; à confirmer sur le catalogue du fabricant.</p>
</main></html>`);
if (image) {
  const b = await playwright().chromium.launch(OPTIONS), p = await b.newPage({ viewport: { width: 2200, height: 1700 } });
  await p.goto(`file://${page}`); await p.screenshot({ path: image }); await b.close();
}
