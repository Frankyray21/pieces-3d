// Calque : le modèle rendu sans perspective, exactement sous l'angle d'un dessin du manuel, posé sur la page.
//   node src/refonte/_du311/outils/calque.mjs --eq du311 --vue P170 --page P170 --port 5201 --sortie /tmp/c.jpg \
//     --points "x,y,z@px,py;x,y,z@px,py;…" [--az 45] [--el 35.264] [--zone x0,y0,x1,y1] [--ech px_par_m] [--seul 3,5] [--ancien]
// points : au moins deux points du modèle (m, repère de l'assemblage) et leur place sur la page (pixels, voir page.py) ;
//   un seul suffit avec --ech. Le programme en tire l'échelle et le décalage, et dit l'écart restant de chacun (en mm).
// Les vues d'ensemble du manuel sont isométriques vraies (el 35.264) : az = côté d'où l'on regarde, de +X (0) vers +Z (90) ;
//   45, 135, 225 ou 315. Vues d'équerre : el 0 (de côté) ou 90 (de dessus).
// L'image donne trois cases : le modèle ; la page en bleu par-dessus le modèle ; la page.
// --seul : ne montre que ces repères de la liste.
import { writeFileSync } from 'node:fs';
import { place, playwright, OPTIONS } from '../../../../scripts/outils/place.mjs';
const val = (n, d = null) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const eq = val('--eq'), vue = val('--vue'), pg = val('--page', vue), port = val('--port', '5173'), sortie = val('--sortie', '/tmp/calque.jpg');
const az = (+val('--az', 45) * Math.PI) / 180, el = (+val('--el', 35.264) * Math.PI) / 180;
const pts = (val('--points') || '').split(';').filter(Boolean).map((s) => { const [a, b] = s.split('@'); return { m: a.split(',').map(Number), p: b.split(',').map(Number) }; });
if (!eq || !vue || !pts.length) { console.log('Il manque --eq, --vue ou --points.'); process.exit(2); }
const D = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];            // vers la caméra
const R = [Math.sin(az), 0, -Math.cos(az)];                                                     // droite de l'image
const U = [-Math.sin(el) * Math.cos(az), Math.cos(el), -Math.sin(el) * Math.sin(az)];           // haut de l'image
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const q = pts.map((o) => ({ u: dot(o.m, R), v: -dot(o.m, U), x: o.p[0], y: o.p[1] }));
const moy = (k) => q.reduce((s, o) => s + o[k], 0) / q.length;
const mu = moy('u'), mv = moy('v'), mx = moy('x'), my = moy('y');
let s = +val('--ech', 0);
if (!s) {
  let n = 0, d = 0; for (const o of q) { n += (o.u - mu) * (o.x - mx) + (o.v - mv) * (o.y - my); d += (o.u - mu) ** 2 + (o.v - mv) ** 2; }
  s = n / d;
}
const ox = mx - s * mu, oy = my - s * mv;
console.log(`échelle ${s.toFixed(1)} px/m en vraie grandeur (${(s * Math.sqrt(2 / 3)).toFixed(1)} px/m le long des axes en isométrie)`);
q.forEach((o, i) => console.log(`  point ${i + 1} : écart ${Math.round(((ox + s * o.u - o.x) / s) * 1000)} ; ${Math.round(((oy + s * o.v - o.y) / s) * 1000)} mm`));
await place('rendu');
const b = await playwright().chromium.launch(OPTIONS), p = await b.newPage({ viewport: { width: 900, height: 700 } });
const err = []; p.on('pageerror', (e) => err.push(e.message));
await p.goto(`http://localhost:${port}/${process.argv.includes('--ancien') ? '?ancien' : ''}#${eq}.${vue}`, { waitUntil: 'load' });
await p.waitForFunction(() => window.viewer?.model && document.querySelector('#loading')?.hidden !== false, null, { timeout: 150000 }).catch((e) => { console.log('KO', e.message, err.join(' | ')); process.exit(1); });
await p.waitForTimeout(1200);
const zone = val('--zone') ? val('--zone').split(',').map(Number) : null, seul = val('--seul') ? val('--seul').split(',') : null;
const url = await p.evaluate(async ([src, zone, seul, D, R, U, s, ox, oy]) => {
  const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  const [x0, y0, x1, y1] = zone || [0, 160, img.width, img.height - 230];
  const W = 900, H = Math.round((W * (y1 - y0)) / (x1 - x0));
  const w = window.viewer; w.insets = null; w.frame({ instant: true }); w.labelsVisible = false;
  if (seul) for (const o of w.model.parts) o.visible = seul.includes(String(o.userData.partRef));
  const r = w.renderer; w.resize && (w.resize = () => {});
  const c = w.camera, V = w.controls.target.clone();
  const a = ((x0 + x1) / 2 - ox) / s, b2 = (oy - (y0 + y1) / 2) / s;
  const T = w.model.root.localToWorld(V.clone().set(R[0] * a + U[0] * b2, R[1] * a + U[1] * b2, R[2] * a + U[2] * b2));
  const fov = 0.8, dist = (y1 - y0) / s / 2 / Math.tan((fov * Math.PI) / 360);
  const cad = () => new Promise((k) => requestAnimationFrame(() => requestAnimationFrame(k)));
  w.controls.minDistance = 0; w.controls.maxDistance = Infinity; w.controls.minPolarAngle = 0; w.controls.maxPolarAngle = Math.PI;
  const regler = () => {
    r.setPixelRatio(1); r.setSize(W, H, false); c.fov = fov; c.aspect = W / H; c.near = Math.max(0.1, dist - 30); c.far = dist + 30;
    c.position.set(T.x + D[0] * dist, T.y + D[1] * dist, T.z + D[2] * dist); c.up.set(0, 1, 0);
    if (Math.abs(D[1]) > 0.999) c.up.set(U[0], U[1], U[2]);
    c.lookAt(T); c.updateProjectionMatrix(); c.updateMatrixWorld();
  };
  w.controls.enabled = false; w.controls.target.copy(T); await cad(); await new Promise((k) => setTimeout(k, 500));
  regler(); r.render(w.scene, c);
  const o = document.createElement('canvas'); o.width = W * 3; o.height = H; const g = o.getContext('2d');
  g.fillStyle = '#e9ecef'; g.fillRect(0, 0, W * 3, H);
  g.drawImage(r.domElement, 0, 0, W, H); g.drawImage(r.domElement, W, 0, W, H);
  g.drawImage(img, x0, y0, x1 - x0, y1 - y0, W * 2, 0, W, H);
  // Page en bleu : seuls ses traits sont posés sur le modèle.
  const t = document.createElement('canvas'); t.width = W; t.height = H; const h = t.getContext('2d'); h.drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, W, H);
  const d = h.getImageData(0, 0, W, H), e = d.data; for (let i = 0; i < e.length; i += 4) { e[i + 3] = Math.min(255, (255 - (e[i] + e[i + 1] + e[i + 2]) / 3) * 1.3); e[i] = 0; e[i + 1] = 60; e[i + 2] = 255; } h.putImageData(d, 0, 0);
  g.drawImage(t, W, 0);
  return o.toDataURL('image/jpeg', 0.88);
}, [`/equipment/${eq}/${pg[0] === 'U' ? 'utilisation' : 'pages'}/${pg}.webp`, zone, seul, D, R, U, s, ox, oy]);
writeFileSync(sortie, Buffer.from(url.split(',')[1], 'base64'));
console.log(sortie, err.join(' | '));
await b.close(); process.exit(0);
