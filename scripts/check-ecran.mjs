// Contrôle de l'écran dans un vrai navigateur (Playwright) : une ligne choisie dans la liste des pièces ouvre sa fiche, et
// la pièce doit rester visible à côté. À chaque taille d'écran, du téléphone au grand moniteur :
//  - au moins 40 % de la scène reste libre (ni fiche, ni outils, ni atelier par-dessus) ;
//  - la pièce choisie s'y voit en entier, sans toucher à rien ;
//  - la fiche fermée, la liste des assemblages, les outils et l'atelier sont revenus, et rien ne couvre la pièce.
// Le modèle est construit et cadré, mais pas dessiné (rien à regarder ici) : quelques secondes par taille.
//
// Usage : node scripts/check-ecran.mjs [équipement.vue] [LxH …]   (défaut : stm-1500.P002, onze tailles)
// Playwright n'est pas une dépendance du projet : voir scripts/outils/place.mjs.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import config, { vues3d } from '../vite.config.js';
import { OPTIONS, playwright } from './outils/place.mjs';

const args = process.argv.slice(2);
const vue = args.find((a) => a.includes('.')) || 'stm-1500.P002';
const demandees = args.filter((a) => /^\d+x\d+$/.test(a));
const TAILLES = demandees.length ? demandees
  : ['360x740', '740x360', '600x960', '932x430', '1000x520', '1024x600', '1280x620', '1366x650', '800x1280', '1280x800', '1920x1080'];
const MINIMUM = 40; // % de la scène

let failed = false;
const verifie = (ok, msg) => { console.log(`${ok ? '✓' : '✕'} ${msg}`); if (!ok) failed = true; };
const vite = await createServer({
  root: join(import.meta.dirname, '..'), configFile: false, define: config.define, logLevel: 'error', cacheDir: join(tmpdir(), 'pieces-3d-check-ecran'),
  plugins: [{ ...vues3d, apply: 'serve' }], // la page ne charge que le modèle de la machine ouverte, comme en ligne
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, fs: { strict: false } }, // node_modules peut être un lien
});
await vite.listen();
const navigateur = await playwright().chromium.launch(OPTIONS);

/** Dans la page : part libre de la scène (%), pièce choisie entière et découverte ?, repères de l'interface. */
const mesurer = () => {
  const boite = (s) => { const e = document.querySelector(s); const r = e?.getBoundingClientRect(); return e && r.width && r.height && getComputedStyle(e).visibility !== 'hidden' ? r : null; };
  const vp = document.querySelector('#viewport'), st = document.querySelector('#stage').getBoundingClientRect();
  const libre = (x, y) => vp.contains(document.elementFromPoint(x, y));
  let vus = 0;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) vus += libre(st.x + (st.width * (i + 0.5)) / 24, st.y + (st.height * (j + 0.5)) / 24);
  // Boîte de la pièce à l'écran, d'après la caméra du visualiseur
  const v = window.viewer, r = vp.getBoundingClientRect(), xs = [], ys = [];
  v.camera.updateMatrixWorld();
  for (const o of v.selectedObjs) {
    o.updateWorldMatrix(true, true);
    o.traverse((m) => {
      if (!m.isMesh || !m.visible) return;
      const b = m.isInstancedMesh ? (m.computeBoundingBox(), m.boundingBox) : (m.geometry.computeBoundingBox(), m.geometry.boundingBox);
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
        const p = b.min.clone().set(x, y, z).applyMatrix4(m.matrixWorld).project(v.camera);
        xs.push(r.x + ((p.x + 1) / 2) * r.width); ys.push(r.y + ((1 - p.y) / 2) * r.height);
      }
    });
  }
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let cachee = xs.length ? 0 : 121;
  if (xs.length) for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) cachee += !libre(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * j) / 10);
  return { libre: Math.round((100 * vus) / 576), cachee, piece: [x0, y0, x1 - x0, y1 - y0].map(Math.round), fiche: !!boite('#sidepanel'), rail: !!boite('#rail'), outils: !!boite('#btn-assemble'), atelier: !!boite('#dock') };
};

try {
  const page = await navigateur.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => verifie(false, `erreur dans la page : ${e.message}`));
  await page.addInitScript(() => {
    localStorage.setItem('pieces3d.gestes', '1'); // aide des gestes déjà lue
    // Rien n'est dessiné : le visualiseur garde sa caméra et ses pièces, l'image reste vide.
    let v; Object.defineProperty(window, 'viewer', { configurable: true, get: () => v, set: (x) => { v = x; x.renderer.render = () => {}; } });
  });
  await page.goto(`http://127.0.0.1:${vite.httpServer.address().port}/#${vue}`, { waitUntil: 'commit' });
  const pret = () => page.waitForFunction(() => window.viewer?.model && document.querySelector('#loading').hidden && document.querySelectorAll('#rows tr[data-key]').length, null, { timeout: 240000, polling: 200 });
  await pret();
  for (const t of TAILLES) {
    const [width, height] = t.split('x').map(Number), telephone = width <= 900;
    await page.setViewportSize({ width, height });
    if (telephone) await page.click('#mtabs button[data-pane="panel"]');
    await page.waitForTimeout(300);
    // Clic dans la page : sur un écran bas, l'en-tête collant de la liste couvre la ligne et arrêterait celui de Playwright
    await page.evaluate(() => { const tr = document.querySelectorAll('#rows tr[data-key]')[1]; tr.scrollIntoView({ block: 'center' }); tr.click(); });
    await page.waitForTimeout(600);
    const m = await page.evaluate(mesurer);
    verifie(m.fiche && m.libre >= MINIMUM, `${t} : ligne choisie, ${m.libre} % de la scène libre${m.fiche ? '' : ' (fiche absente)'}`);
    verifie(!m.cachee, `${t} : pièce choisie ${m.cachee ? `cachée à ${Math.round((100 * m.cachee) / 121)} %` : 'visible en entier'} (${m.piece[2]} × ${m.piece[3]} px)`);
    await page.click('.sp-close');
    if (telephone) await page.click('#mtabs button[data-pane="stage"]');
    await page.waitForTimeout(600);
    const f = await page.evaluate(mesurer);
    verifie(!f.fiche && f.outils && f.atelier && (telephone || f.rail) && !f.cachee, `${t} : fiche fermée, ${[!f.outils && 'outils absents', !f.atelier && 'atelier absent', !telephone && !f.rail && 'liste des assemblages absente', f.cachee && `pièce cachée à ${Math.round((100 * f.cachee) / 121)} %`].filter(Boolean).join(', ') || 'tout est revenu et la pièce se voit encore'}`);
  }
} finally {
  await navigateur.close();
  await vite.close();
}
process.exit(failed ? 1 : 0);
