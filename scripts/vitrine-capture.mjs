// Image du catalogue des équipements (public/equipment/<id>/vitrine.webp) : la vue « équipement seul » de
// l'application, sans interface, cadrée serré autour de la machine entière (rien de coupé sur les bords).
//
// Usage (serveur de développement lancé : npx vite --port 5173) :
//   node scripts/vitrine-capture.mjs <id> [<id> ...]
// Pour chaque équipement : capture de la scène (1800 x 1200), boîte écran du modèle lue sur l'alpha du canevas
// (rendu sans la grille), recul de la caméra si la machine touche un bord, puis recadrage 3:2 avec marge et
// réduction à 1170 x 780 (scripts/vitrine-recadre.py, Python + Pillow).
// Vignettes des listes (public/equipment/<id>/thumbnail.webp, 780 x 520), même cadrage : NOM=thumbnail.webp.
// Équipement dont la vue d'ensemble est une mise en scène (scie posée sur une planche) : VUE=P01 montre cette page-là.
// Playwright n'est pas une dépendance du projet : variable PW = chemin du paquet installé
// (ex. PW=$(npm root -g)/playwright).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');
const racine = fileURLToPath(new URL('..', import.meta.url));
const base = process.env.URL || 'http://localhost:5173';
const ids = process.argv.slice(2);
if (!ids.length) { console.error('usage : node scripts/vitrine-capture.mjs <id> [<id> ...]'); process.exit(1); }
const W = 1800, H = 1200;
const NOM = process.env.NOM || 'vitrine.webp';
const VUE = process.env.VUE || 'equipement';
mkdirSync(`${racine}scratch/vitrine`, { recursive: true });

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const id of ids) {
  const out = `${racine}scratch/vitrine/${id}.png`;
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => { if (m.type() === 'error' && /shader|program|THREE/i.test(m.text())) console.log('ERR', m.text().slice(0, 600)); });
  await p.goto(`${base}/#${id}.${VUE}`, { waitUntil: 'networkidle' });
  await p.waitForFunction((seul) => (!seul || document.body.classList.contains('vitrine-seul')) && window.viewer?.model, VUE === 'equipement', { timeout: 120000 });
  await p.waitForTimeout(6000);
  // Masque tout ce qui recouvre la scène (barre, étiquettes, panneaux).
  await p.evaluate(() => {
    const cv = document.querySelector('#viewport canvas');
    const r = cv.getBoundingClientRect();
    const keep = new Set();
    for (let e = cv; e; e = e.parentElement) keep.add(e);
    for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) {
      const x = r.left + (r.width - 2) * i / 40 + 1, y = r.top + (r.height - 2) * j / 40 + 1;
      for (const e of document.elementsFromPoint(x, y)) {
        if (keep.has(e)) continue;
        // élément recouvrant : on le masque (et ses ancêtres qui ne contiennent pas la scène)
        let t = e;
        while (t.parentElement && !keep.has(t.parentElement) && !t.parentElement.contains(cv)) t = t.parentElement;
        t.style.setProperty('visibility', 'hidden', 'important');
      }
    }
  });
  const nextFrames = () => p.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 200)))));
  // Boîte écran du modèle : rendu sans la grille, lecture de l'alpha du canevas.
  const bbox = async () => {
    await p.waitForSelector('#viewport canvas', { timeout: 60000 });
    await p.evaluate(() => { viewer.grid.visible = false; viewer.invalidate(); });
    await nextFrames(); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const cv = document.querySelector('#viewport canvas');
      const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
      const g = c.getContext('2d'); g.drawImage(cv, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      return { x0, y0, x1, y1, w: c.width, h: c.height, cw: cv.clientWidth };
    });
    await p.evaluate(() => { viewer.grid.visible = true; viewer.invalidate(); });
    return r;
  };
  let r = await bbox();
  // Vue cadrée sur une partie du modèle (view.cadre : unité réelle du registre, cadrée sur la foreuse photographiée) :
  // l'image garde ce cadrage, refait sans les marges de l'interface, au lieu de reculer jusqu'à tout montrer.
  const cadre = await p.evaluate(() => {
    if (!viewer.model?.view?.cadre) return false;
    viewer.insets = null;
    viewer.frame({ instant: true });
    return true;
  });
  if (cadre) {
    await nextFrames(); await p.waitForTimeout(1500);
    r = { x0: 0, y0: 0, x1: r.w, y1: r.h, w: r.w, h: r.h, cw: r.cw };
  }
  for (let k = 0; k < 4 && !cadre; k++) {
    const m = 8; // px du bord
    const touche = r.x0 < m || r.y0 < m || r.x1 > r.w - m || r.y1 > r.h - m;
    if (!touche) break;
    console.log('recul de la caméra', JSON.stringify(r));
    await p.evaluate(() => {
      const c = viewer.camera, t = viewer.controls.target;
      c.position.sub(t).multiplyScalar(1.25).add(t); viewer.controls.update(); viewer.invalidate();
    });
    r = await bbox();
  }
  await nextFrames(); await p.waitForTimeout(1500);
  const cv = await p.$('#viewport canvas');
  await cv.screenshot({ path: out });
  execFileSync('python3', [`${racine}scripts/vitrine-recadre.py`, out, JSON.stringify(r), `${racine}public/equipment/${id}/${NOM}`, cadre ? '0' : '0.07', NOM === 'thumbnail.webp' ? '780' : '1170'], { stdio: 'inherit' });
  console.log(`${id} : ${JSON.stringify(r)}`);
  await p.close();
}
await b.close();
