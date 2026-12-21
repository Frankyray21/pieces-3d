// Vignettes de l'accueil de la page Simulation, tirées des simulations elles-mêmes (navigateur Chromium via Playwright).
// Pour chaque machine : ouvre la simulation de l'aperçu (?qualite=haute#<id>), attend la fin du chargement, avance le
// cycle jusqu'au forage, pose la caméra sur un cadrage choisi, masque l'interface (tout sauf la vue 3D),
// puis enregistre <sortie>/<id>.webp en 3:2 (1200 × 800, 150 Ko au plus). Le WebP est encodé par Chromium lui-même
// (canvas.toDataURL('image/webp')) : aucune dépendance à ajouter.
//
// Mode d'emploi (aperçu de la page compilée lancé à part) :
//   npm run build
//   npx vite preview --port 4182 --strictPort &
//   node scripts/vignettes-simulation.mjs --url http://localhost:4182/beta-k7r2q9/ --out public/beta-k7r2q9/vignettes
//   node scripts/vignettes-simulation.mjs --url http://localhost:4182/beta-k7r2q9/ --out public/beta-k7r2q9/vignettes stm-1500 dr1500-u
// Sans nom de machine, toutes les machines du tableau CADRAGES sont refaites. Options : --url (défaut
// http://localhost:4182/beta-k7r2q9/), --out (défaut public/beta-k7r2q9/vignettes), --max-ko 150, --qualite haute.
// Les vignettes vont dans public/ : relancer `npm run build` (ou les recopier dans dist/beta-k7r2q9/vignettes/) pour
// les voir dans l'aperçu.
// Playwright n'est pas une dépendance du projet : variable PW = chemin du paquet installé (ex. PW=$(npm root -g)/playwright).
// Rendu logiciel (sans carte graphique) : compter une à trois minutes par machine.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');

const args = process.argv.slice(2);
const opt = (nom, def) => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 ? args.splice(i, 2)[1] : def;
};
const url = opt('url', 'http://localhost:4182/beta-k7r2q9/');
const sortie = opt('out', 'public/beta-k7r2q9/vignettes');
const maxOctets = Number(opt('max-ko', '150')) * 1024;
const qualite = opt('qualite', 'haute');
const L = 1200, H = 800;

// Cadrage de chaque vignette : une vue de la machine (m.vues), un rapprochement de la caméra vers sa cible (0 = vue
// telle quelle, 0,2 = 20 % plus près, −0,1 = 10 % plus loin) et une hauteur ajoutée à la caméra et à sa cible (m).
// La vue « ensemble » montre la machine et son décor ; la vignette (3:2) est moins large que l'écran (16:9).
const CADRAGES = {
  'stm-1500': { vue: 'ensemble', rapprocher: -0.08, monter: 0.1 },
  'dr1500-u': { vue: 'ensemble', rapprocher: -0.08, monter: 0.1 },
  'cubex-mri-5200': { vue: 'ensemble', rapprocher: -0.06, monter: 0.35 },
};
const ids = args.length ? args : Object.keys(CADRAGES);

// interface de l'écran de simulation masquée pour la photo : tout ce qui n'est pas la vue 3D (barre, mesures, cycle,
// commandes, panneaux, étiquettes, chargement), quel que soit le détail de l'écran
const MASQUE = '.sm-sim > :not(.sm-vue) { display: none !important; }';

mkdirSync(sortie, { recursive: true });
const navigateur = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let echecs = 0;
try {
  for (const id of ids) {
    const c = CADRAGES[id];
    if (!c) { console.error(`${id} : machine inconnue (attendu : ${Object.keys(CADRAGES).join(', ')})`); echecs++; continue; }
    const t0 = Date.now();
    const ctx = await navigateur.newContext({ viewport: { width: L, height: H }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.error(`${id} : erreur de la page : ${e.message}`));
    try {
      // aide=non : pas d'aide de première ouverture par-dessus la vue
      await page.goto(`${url}?qualite=${qualite}&aide=non#${id}`);
      await page.waitForSelector('#chargement.fini', { state: 'attached', timeout: 300000 });
      // les travailleurs arrivent après la foreuse : on les attend (sans eux au bout de deux minutes)
      await page.waitForFunction(() => { let n = 0; window.__sim.m.objet.traverse((o) => { if (o.isSkinnedMesh) n++; }); return n > 1; }, null, { timeout: 120000, polling: 1000 }).catch(() => console.error(`${id} : travailleurs absents`));
      // forage en cours : le cycle avance jusqu'à une étape de forage, puis encore un peu (tige engagée)
      const ok = await page.evaluate(() => {
        const m = window.__sim.m;
        let n = 0;
        for (let i = 0; i < 4000 && n < 60; i++) { m.avancer(0.05, 60); if (m.estForage()) n++; }
        return m.estForage();
      });
      if (!ok) console.error(`${id} : le cycle n'est pas en forage (la vignette est prise quand même)`);
      await page.evaluate(({ vue, rapprocher = 0, monter = 0 }) => {
        const s = window.__sim, v = s.m.vues[vue];
        const pos = v.pos.map((p, i) => p + (v.cible[i] - p) * rapprocher + (i === 1 ? monter : 0));
        const cible = v.cible.map((p, i) => p + (i === 1 ? monter : 0));
        s.sc.allerA(pos, cible, true);
        // deux secondes de forage à 30 images/s : poussière, eau et éclats au collet (le rendu logiciel est trop lent
        // pour que la boucle de l'écran les fasse apparaître à temps)
        for (let i = 0; i < 60; i++) { s.m.avancer(1 / 30, 1); s.m.effets(1 / 30, s.fx); s.fx.maj(1 / 30, 0); }
      }, c);
      await page.addStyleTag({ content: MASQUE });
      await page.waitForTimeout(2500);
      // arrêt sur image : la scène ne bouge plus pendant la capture
      await page.evaluate(() => { const b = document.querySelector('#lecture'); if (b && (b.getAttribute('aria-label') || b.textContent).trim() === 'Pause') b.click(); });
      await page.waitForTimeout(1500);
      const png = await page.screenshot({ type: 'png', timeout: 180000 });
      // encodage WebP par Chromium : qualité abaissée par paliers jusqu'à passer sous le plafond
      const webp = await page.evaluate(async ({ b64, L, H, max }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const cv = document.createElement('canvas');
        cv.width = L; cv.height = H;
        cv.getContext('2d').drawImage(img, 0, 0, L, H);
        let q = 0.82, d;
        for (;;) {
          d = cv.toDataURL('image/webp', q);
          if (!d.startsWith('data:image/webp')) throw new Error('ce navigateur n\'encode pas le WebP');
          if ((d.length - 23) * 0.75 <= max || q <= 0.4) break;
          q -= 0.06;
        }
        return { b64: d.slice(d.indexOf(',') + 1), q };
      }, { b64: png.toString('base64'), L, H, max: maxOctets });
      const octets = Buffer.from(webp.b64, 'base64');
      const fichier = join(sortie, `${id}.webp`);
      writeFileSync(fichier, octets);
      console.log(`${fichier} : ${L} × ${H}, ${Math.round(octets.length / 1024)} Ko (qualité ${webp.q.toFixed(2)}), ${Math.round((Date.now() - t0) / 1000)} s`);
    } catch (err) {
      console.error(`${id} : échec : ${err.message}`);
      echecs++;
    } finally {
      await ctx.close();
    }
  }
} finally {
  await navigateur.close();
}
process.exit(echecs ? 1 : 0);
