// Clichés d'un modèle dans le vrai visualiseur du site (npm run dev doit tourner).
//   node scripts/rendu.mjs <dossier sortie> <port> "<az,el,dist[,x,y,z]>;…" <id[.VUE]> …
// az : angle autour de la machine, relatif à la vue d'ouverture du site (0 = elle, 180 = derrière) ; el : hauteur en
// degrés ; dist : 1 = vue d'ouverture, 0.4 = gros plan ; x,y,z (facultatif) : point visé, en mètres dans le modèle.
// TAILLE=1400x900 change le format ; ANCIEN=1 montre l'ancien modèle d'un équipement déjà refait. Au plus quatre
// rendus à la fois sur la machine (fichiers-verrous dans /tmp). Sort <id>-<n>.jpg.
import { mkdirSync, writeFileSync } from 'node:fs';
import { place, playwright, OPTIONS } from './outils/place.mjs';
const [out, port, vues, ...ids] = process.argv.slice(2);
if (!ids.length) { console.log('node scripts/rendu.mjs <sortie> <port> "<az,el,dist[,x,y,z]>;…" <id[.VUE]> …'); process.exit(2); }
mkdirSync(out, { recursive: true });
await place('rendu');
const [W, H] = (process.env.TAILLE || '900x600').split('x').map(Number);
const b = await playwright().chromium.launch(OPTIONS);
for (const id of ids) {
  const t0 = Date.now(), err = [], p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => err.push(e.message));
  try {
    await p.goto(`http://localhost:${port}/${process.env.ANCIEN ? '?ancien' : ''}#${id.includes('.') ? id : `${id}.equipement`}`, { waitUntil: 'load' });
    await p.waitForFunction(() => window.viewer?.model && document.querySelector('#loading')?.hidden !== false, null, { timeout: 150000 });
    await p.waitForTimeout(2000);
    let k = 0;
    for (const v of vues.split(';')) {
      const q = v.split(',').map(Number);
      const url = await p.evaluate(async ([[az, el, d, x, y, z], first]) => {
        const w = window.viewer;
        if (first) { w.insets = null; w.frame({ instant: true }); w.labelsVisible = false; w.__p = w.camera.position.clone(); w.__t = w.controls.target.clone();
          // Le site recadre encore la vue une ou deux fois après l'ouverture : la première image sortait sous un autre angle.
          w.frame = w.lookAt = () => {}; w.tweens = w.tweens.filter((q) => q.kind !== 'camera'); }
        const t = Number.isFinite(z) ? w.model.root.localToWorld(w.__t.clone().set(x, y, z)) : w.__t;
        const o = w.__p.clone().sub(w.__t), r = o.length() * (d || 1), a = Math.atan2(o.z, o.x) + (az * Math.PI) / 180, e = (el * Math.PI) / 180;
        w.controls.minDistance = 0; w.camera.near = Math.min(w.camera.near, r * 0.05); w.camera.updateProjectionMatrix();
        const viser = () => { w.camera.position.set(t.x + r * Math.cos(e) * Math.cos(a), t.y + r * Math.sin(e), t.z + r * Math.cos(e) * Math.sin(a)); w.controls.target.copy(t); w.controls.update(); w.invalidate(); };
        viser();
        const cad = () => new Promise((s) => requestAnimationFrame(() => requestAnimationFrame(s)));
        await cad(); await new Promise((s) => setTimeout(s, first ? 1400 : 500)); viser(); await cad(); await new Promise((s) => setTimeout(s, 300));
        const c = document.createElement('canvas'), s = w.renderer.domElement; c.width = s.width; c.height = s.height;
        const g = c.getContext('2d'), css = getComputedStyle(document.querySelector('.stage')), col = (n) => css.getPropertyValue(n).trim();
        // Fond du site (styles.css, .stage : dégradé radial 120 % × 90 % centré à 50 %, 20 %), que le canevas laisse voir.
        g.save(); g.translate(c.width * 0.5, c.height * 0.2); g.scale(c.width * 1.2, c.height * 0.9);
        const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, col('--stage-a')); f.addColorStop(1, col('--stage-b')); g.fillStyle = f; g.fillRect(-2, -2, 4, 4); g.restore();
        g.drawImage(s, 0, 0);
        return c.toDataURL('image/jpeg', 0.88);
      }, [q, k === 0]);
      writeFileSync(`${out}/${id}-${k++}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log('ok', id, `${((Date.now() - t0) / 1000).toFixed(0)} s`, err.join(' | '));
  } catch (e) { console.log('KO', id, e.message.slice(0, 150), err.join(' | ')); }
  await p.close();
}
await b.close();
process.exit(0);
