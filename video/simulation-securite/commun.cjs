// Outils communs : ouverture de la page, horloge virtuelle (temps piloté image par image), masquage de l'interface.
const { chromium } = require('playwright');
const PORT = process.env.PORT || 4173; // serveur d'essai (npx vite preview --port 4173)
async function ouvrir(hash = 'stm-1500', { W = 1280, H = 720, Q = 'basse' } = {}) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:${PORT}/beta-k7r2q9/?qualite=${Q}&aide=non#${hash}`);
  await p.waitForFunction(() => window.__sim && document.querySelector('#chargement')?.classList.contains('fini'), null, { timeout: 300000, polling: 1000 });
  // personnages (.glb) chargés
  await p.waitForFunction(() => { const s = window.__sim.sc.scene; const a = s.getObjectByName('aide-foreur'), f = s.getObjectByName('foreur'); return a && f && a.children.length > 0 && f.children.length > 0; }, null, { timeout: 300000, polling: 1000 }).catch(() => errs.push('(personnages non chargés à temps)'));
  return { b, p, errs };
}
// Horloge virtuelle : performance.now() et requestAnimationFrame ne suivent plus le temps réel ; chaque appel à
// __pas(ms) avance l'heure de ms et joue une image (boucle de la scène, coupe, séquence, bulles…).
async function horlogeVirtuelle(p) {
  await p.evaluate(() => {
    if (window.__pas) return;
    const q = [];
    const reel = performance.now.bind(performance);
    window.__vt = reel() + 500;
    performance.now = () => window.__vt;
    window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
    window.__pas = (ms) => { window.__vt += ms; const l = q.splice(0); for (const cb of l) { try { cb(window.__vt); } catch (e) { console.error('image', e && e.message); } } return l.length; };
  });
  // la boucle en cours (rAF réel déjà demandé) passe une fois sur la fausse horloge
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__pas(0); window.__pas(0); });
}
const CSS_SANS_UI = '.sm-cycle,.sm-mesures,.sm-barre,.sm-entete,.sm-etiquette,.sm-etiq,.et-calque,.sm-carte,.sm-etape,#cycle{display:none!important}';
module.exports = { ouvrir, horlogeVirtuelle, CSS_SANS_UI };
