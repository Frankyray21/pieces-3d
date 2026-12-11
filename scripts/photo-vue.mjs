// Rendu d'un modèle depuis une caméra donnée, pour le comparer à une PHOTO de la machine réelle (unités du registre,
// docs/registre.md) : on cherche la caméra du photographe (position, point visé, champ), on rend le modèle de ce point
// de vue et on met la photo et le rendu côte à côte, puis fondus l'un dans l'autre.
//
// Usage (serveur de développement lancé, ex. npx vite --port 5173) :
//   node scripts/photo-vue.mjs --eq stm1500-2877 --cam 3.2,1.6,2.4 --cible 0,0.9,0 [--fov 60]
//        [--vue P010] [--photo /chemin/photo.png] [--out scratch/photo/2877-1.png] [--taille 1600x1200]
//        [--roulis 2] [--grille] [--url http://localhost:5173]
//   --eq      équipement ; --vue : assemblage (par défaut la vue d'ensemble, en vue « équipement seul », usure comprise)
//   --cam     position de la caméra [x,y,z] et --cible point visé, en mètres, dans le repère de la vue affichée
//   --fov     champ VERTICAL en degrés (téléphone tenu debout, objectif principal : environ 65 à 75 ; grand-angle : 90+)
//   --photo   photo à comparer : le rendu prend ses proportions ; sorties <out> (rendu seul), <out>-cote.png
//             (photo | rendu) et <out>-fondu.png (moitié-moitié)
//   --roulis  inclinaison de l'appareil (degrés, sens horaire) appliquée au rendu avant comparaison
//   --grille  garde la grille du sol (retirée par défaut)
// Sans --cam : la vue par défaut du site (cadrage automatique). La position de la caméra trouvée et le champ sont
// affichés à la fin (à noter dans docs/unites/<id>.md).
// Playwright n'est pas une dépendance du projet : variable PW = chemin du paquet (ex. PW=$(npm root -g)/playwright).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');
const args = process.argv.slice(2);
const opt = (nom, def = null) => { const i = args.indexOf(`--${nom}`); return i >= 0 ? args.splice(i, 2)[1] : def; };
const drapeau = (nom) => { const i = args.indexOf(`--${nom}`); if (i >= 0) args.splice(i, 1); return i >= 0; };
const vec = (s) => (s ? s.split(',').map(Number) : null);
const eq = opt('eq');
if (!eq) { console.error('usage : node scripts/photo-vue.mjs --eq <id> --cam x,y,z --cible x,y,z [--fov 60] [--photo p.png] [--out o.png]'); process.exit(1); }
const vue = opt('vue');
const cam = vec(opt('cam')), cible = vec(opt('cible'));
const fov = Number(opt('fov', 0)) || null;
const photo = opt('photo');
const out = resolve(opt('out', `scratch/photo/${eq}.png`));
const roulis = Number(opt('roulis', 0));
const base = opt('url', process.env.URL || 'http://localhost:5173');
const grille = drapeau('grille');
let [W, H] = (opt('taille', '1600x1200')).split('x').map(Number);
const py = (code, ...a) => execFileSync('python3', ['-I', '-c', code, ...a], { encoding: 'utf8' }).trim();
if (photo) {
  // Proportions de la photo, plus grand côté à 1600 px.
  const [pw, ph] = py('import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]); print(im.size[0], im.size[1])', photo).split(' ').map(Number);
  const k = 1600 / Math.max(pw, ph);
  W = Math.round(pw * k); H = Math.round(ph * k);
}
mkdirSync(dirname(out), { recursive: true });

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`${base}/#${eq}.${vue || 'equipement'}`, { waitUntil: 'networkidle' });
await p.waitForFunction(() => window.viewer?.model && document.querySelector('#loading')?.hidden !== false, null, { timeout: 180000 });
if (!vue) await p.waitForFunction(() => document.body.classList.contains('vitrine-seul'), null, { timeout: 60000 });
await p.waitForTimeout(4000);
// La scène prend toute la fenêtre : tout ce qui n'est pas un ancêtre du canevas est retiré de la page, et chaque
// ancêtre est étendu à la fenêtre (le rendu a alors exactement les proportions demandées).
await p.evaluate(() => {
  const cv = document.querySelector('#viewport canvas');
  for (let e = cv; e && e !== document.body; e = e.parentElement) {
    for (const f of e.parentElement.children) if (f !== e) f.style.setProperty('display', 'none', 'important');
    if (e !== cv) Object.assign(e.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', margin: '0', padding: '0', transform: 'none', maxWidth: 'none', maxHeight: 'none', zIndex: '99999' });
  }
  window.dispatchEvent(new Event('resize'));
  window.viewer.resize?.();
});
await p.waitForTimeout(800);
const etat = await p.evaluate(({ cam, cible, fov, grille }) => {
  const v = window.viewer, c = v.camera, t = v.controls.target;
  if (fov) { c.fov = fov; c.updateProjectionMatrix(); }
  if (cam) c.position.set(...cam);
  if (cible) t.set(...cible);
  // Hors des butées de la visionneuse (caméra près du sol, de très près ou de très loin).
  Object.assign(v.controls, { minDistance: 0.01, maxDistance: 1e4, minPolarAngle: 0, maxPolarAngle: Math.PI });
  c.near = 0.02; c.far = 2000; c.updateProjectionMatrix();
  v.controls.update();
  v.grid.visible = !!grille;
  v.invalidate();
  return { cam: c.position.toArray().map((x) => +x.toFixed(3)), cible: t.toArray().map((x) => +x.toFixed(3)), fov: c.fov, aspect: +c.aspect.toFixed(4) };
}, { cam, cible, fov, grille });
await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 300)))));
await p.waitForTimeout(2500);
await (await p.$('#viewport canvas')).screenshot({ path: out });
await b.close();
console.log(`${eq}${vue ? `.${vue}` : ''} : ${out}\n  --cam ${etat.cam.join(',')} --cible ${etat.cible.join(',')} --fov ${etat.fov}  (image ${W} x ${H})`);
if (photo || roulis) {
  console.log(py(`
import sys
from PIL import Image
out, photo, roulis = sys.argv[1], sys.argv[2], float(sys.argv[3])
r = Image.open(out).convert('RGB')
if roulis:
    r = r.rotate(-roulis, resample=Image.BICUBIC, fillcolor=(70, 76, 84)); r.save(out)
if photo:
    ph = Image.open(photo).convert('RGB').resize(r.size, Image.LANCZOS)
    cote = Image.new('RGB', (r.size[0] * 2 + 8, r.size[1]), (255, 255, 255))
    cote.paste(ph, (0, 0)); cote.paste(r, (r.size[0] + 8, 0))
    racine = out[:-4]
    cote.save(racine + '-cote.png'); Image.blend(ph, r, 0.5).save(racine + '-fondu.png')
    print('  ' + racine + '-cote.png (photo | rendu), ' + racine + '-fondu.png (fondu)')
`, out, photo || '', String(roulis)));
}
