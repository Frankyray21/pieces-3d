// Planche de gros plans : un cliché par bout de boyau, d'après la sortie de scripts/audit-raccords.mjs --json.
//   node scripts/audit-raccords.mjs --eq stm-1500 P002 --json /tmp/a.json
//   node scripts/planche-raccords.mjs --eq stm-1500 --json /tmp/a.json --port 5173 --sortie /tmp/raccords [--defauts] [--max 48]
// Le site doit tourner (npm run dev). --defauts : seulement les bouts que l'audit met en cause.
// Chaque case porte son numéro, le verdict et la pièce ; le nom complet et la position sont dans <sortie>.txt.
import { readFileSync, writeFileSync } from 'node:fs';
import { place, playwright, OPTIONS } from './outils/place.mjs';
const val = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const eq = val('--eq'), port = val('--port', '5173'), sortie = val('--sortie', '/tmp/raccords'), max = +val('--max', 48), defauts = process.argv.includes('--defauts');
const audit = JSON.parse(readFileSync(val('--json'), 'utf8'));
const L = 420, HT = 320, COL = 6;
await place('rendu');
const nav = await playwright().chromium.launch(OPTIONS);
const notes = [];
let page = 0;
for (const [vue, { bouts, autres }] of Object.entries(audit)) {
  let liste = [...bouts, ...autres.map((a) => ({ ...a, u: a.u || [0.5, 0.6, 0.62], D: a.D || Math.max(0.3, 0.016 * a.r) }))];
  if (defauts) liste = liste.filter((b) => b.v !== 'ok');
  liste.sort((a, b) => (a.v === 'ok') - (b.v === 'ok'));
  if (!liste.length) continue;
  const p = await nav.newPage({ viewport: { width: L, height: HT } });
  await p.goto(`http://localhost:${port}/#${eq}.${vue}`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.viewer?.model && document.querySelector('#loading')?.hidden !== false, null, { timeout: 150000 });
  await p.waitForTimeout(1500);
  for (let i0 = 0; i0 < Math.min(liste.length, max * 4); i0 += max) {
    const lot = liste.slice(i0, i0 + max);
    const url = await p.evaluate(async ([lot, i0, L, HT, COL]) => {
      const w = window.viewer; w.insets = null; w.labelsVisible = false;
      const c = document.createElement('canvas'), lig = Math.ceil(lot.length / COL); c.width = COL * L; c.height = lig * HT;
      const g = c.getContext('2d'); g.fillStyle = '#dfe3e7'; g.fillRect(0, 0, c.width, c.height);
      const cad = () => new Promise((s) => requestAnimationFrame(() => requestAnimationFrame(s)));
      const near = w.camera.near; w.camera.near = 0.01; w.camera.updateProjectionMatrix();
      for (let i = 0; i < lot.length; i++) {
        const b = lot[i], k = b.D * 1.5;
        const o = w.model.root.localToWorld(w.camera.position.clone().set(...b.p));
        w.controls.minDistance = 0; w.controls.target.copy(o); w.camera.position.set(o.x + b.u[0] * k, o.y + b.u[1] * k, o.z + b.u[2] * k); w.controls.update(); w.invalidate();
        await cad(); await new Promise((s) => setTimeout(s, 60)); w.invalidate(); await cad();
        const s = w.renderer.domElement, x = (i % COL) * L, y = Math.floor(i / COL) * HT;
        g.drawImage(s, 0, 0, s.width, s.height, x, y, L, HT);
        g.strokeStyle = b.v === 'ok' ? '#8a94a0' : '#e01b1b'; g.lineWidth = b.v === 'ok' ? 1 : 5; g.strokeRect(x + 1, y + 1, L - 2, HT - 2);
        g.fillStyle = b.v === 'ok' ? 'rgba(20,30,40,.75)' : '#c01010'; g.fillRect(x, y, L, 22); g.fillStyle = '#fff'; g.font = '14px sans-serif';
        g.fillText(`${i0 + i + 1}. ${b.v}${b.mm != null ? ` ${b.mm} mm` : ''}  ${b.piece}`.slice(0, 58), x + 6, y + 16);
      }
      w.camera.near = near; w.camera.updateProjectionMatrix();
      return c.toDataURL('image/jpeg', 0.86);
    }, [lot, i0, L, HT, COL]);
    const nom = `${sortie}-${vue}${i0 ? `-${i0 / max + 1}` : ''}.jpg`;
    writeFileSync(nom, Buffer.from(url.split(',')[1], 'base64')); page++;
    console.log(nom, `${lot.length} bouts`);
  }
  liste.forEach((b, i) => notes.push(`${vue} ${i + 1}. ${b.v}${b.mm != null ? ` ${b.mm} mm` : ''} pièce ${b.piece} rayon ${b.r} mm à ${b.p.join(' ')}${b.d ? ` vers ${b.d.join(' ')}` : ''}${b.vers ? ` → ${b.vers}` : ''}`));
  await p.close();
}
await nav.close();
writeFileSync(`${sortie}.txt`, `${notes.join('\n')}\n`);
console.log(page ? `${sortie}.txt` : 'Rien à montrer.');
process.exit(0);
