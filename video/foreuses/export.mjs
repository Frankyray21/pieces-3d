// Export d'un équipement pour les vidéos des foreuses (Blender) : un nœud « p### » par pièce
// (géométries fusionnées par matériau, étiquettes comprises), et un .json qui donne la boîte,
// le repère et la direction d'éclatement de chaque pièce.
//   PW=$(npm root -g)/playwright node video/foreuses/export.mjs http://localhost:5173 sortie/ id:vue[:nom] …
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const [base, out, ...jobs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
await Promise.all(jobs.map(async (job) => {
  const [eq, vue, nom = eq] = job.split(':');
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(eq, e.message));
  await page.goto(`${base}/README.md`);
  const r = await page.evaluate(async ([eq, vue]) => {
    const m = await import('/video/foreuses/page.js');
    return m.exporter(eq, vue);
  }, [eq, vue]);
  writeFileSync(`${out}/${nom}.json`, JSON.stringify(r.info));
  let n = 0;
  const morceaux = [];
  while (n < r.taille) { morceaux.push(Buffer.from(await page.evaluate((a) => window.__morceau(a), n), 'base64')); n += 24e6; }
  writeFileSync(`${out}/${nom}.glb`, Buffer.concat(morceaux));
  console.log(nom, (r.taille / 1e6).toFixed(0), 'Mo', r.info.pieces.length, 'pièces', (r.info.tris / 1e6).toFixed(2), 'M tris', r.info.materiaux.length, 'matériaux');
  await page.close();
}));
await browser.close();
