// Cherche les faces à l'envers : une peau dont les triangles tournent dans le mauvais sens n'est pas dessinée par devant, et
// la pièce se voit comme un tube creux, ou à travers. Ni check-models ni l'audit des raccords ne le voient.
//   node scripts/audit-envers.mjs <port> <id[.VUE]> …   par l'image (npm run dev doit tourner ; IMAGES=dossier : clichés)
//   node scripts/audit-envers.mjs calcul <id[.VUE]> …   sans navigateur : morceaux fermés dont le volume est négatif, même cachés
// Par l'image :
// Chaque modèle est regardé de dix côtés avec des matières qui disent, pixel par pixel, si la première surface rencontrée
// est vue de face ou de dos. Une surface vue de dos dont la matière n'est pas à deux côtés est un trou à l'écran : la pièce
// est à l'envers, ou c'est une peau ouverte (tube sans bouchon, tôle sans épaisseur) par où l'on voit l'intérieur.
// Sort, par équipement, les pièces touchées : pixels vus de dos (somme des vues), repère, nom, matière, place (m).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { place, playwright, OPTIONS } from './outils/place.mjs';
import { morceauxAlEnvers } from './outils/sens.mjs';
const [port, ...ids] = process.argv.slice(2);
if (!ids.length) { console.log('node scripts/audit-envers.mjs <port> <id[.VUE]> …'); process.exit(2); }
const SEUIL = Number(process.env.SEUIL || 60), IMAGES = process.env.IMAGES;
if (port === 'calcul') {
  // Un morceau à l'envers par ligne de matière et de repère : nombre, aire (cm²), place et taille du plus grand.
  const { Box3, Vector3 } = await import('three'), { buildProcedural } = await import('../src/viewer/assembly.js');
  for (const x of ids) {
    const [id, vue] = x.split('.'), refait = existsSync(new URL(`../src/refonte/${id}/index.js`, import.meta.url));
    const B = (await import(`../src/${refait ? 'refonte' : 'models'}/${id}/index.js`)).default, d = JSON.parse(readFileSync(new URL(`../public/equipment/${id}/data.json`, import.meta.url), 'utf8'));
    if (B.preload) await B.preload();
    const root = buildProcedural(B, vue || d.root || Object.keys(d.assemblies).find((k) => B[k])).root, vus = new Map(), par = new Map();
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m.side === 2) return;
      let l = vus.get(o.geometry); if (!l) vus.set(o.geometry, (l = morceauxAlEnvers(o.geometry)));
      if (!l.length) return;
      let rep = ''; for (let q = o; q && q !== root && !rep; q = q.parent) rep = q.userData?.ref || q.userData?.partRef || '';
      const e = o.matrixWorld.getMaxScaleOnAxis(), k = `${rep}|${m.name || ''}`, g = par.get(k) || { rep, mat: m.name || `#${m.color?.getHexString()}`, n: 0, aire: 0, max: 0 };
      for (const p of l) {
        const a = p.aire * e * e * 1e4; g.n++; g.aire += a;
        if (a > g.max) { const b = new Box3(new Vector3(...p.min), new Vector3(...p.max)).applyMatrix4(o.matrixWorld); g.max = a; g.ou = b.getCenter(new Vector3()).toArray().map((v) => +v.toFixed(3)); g.taille = b.getSize(new Vector3()).toArray().map((v) => +v.toFixed(3)); g.tri = p.triangles; }
      }
      par.set(k, g);
    });
    const L = [...par.values()].sort((a, b) => b.aire - a.aire);
    console.log(`${x} : ${L.reduce((s, g) => s + g.n, 0)} morceaux à l'envers, ${Math.round(L.reduce((s, g) => s + g.aire, 0))} cm²`);
    for (const g of L.slice(0, Number(process.env.MAX || 25))) console.log(`  ${String(Math.round(g.aire)).padStart(6)} cm²  ${String(g.n).padStart(5)} ×  ${g.rep || '-'}  [${g.mat}]  le plus grand : ${g.tri} tri, en ${g.ou.join(', ')}, taille ${g.taille.join(' × ')}`);
  }
  process.exit(0);
}
if (IMAGES) mkdirSync(IMAGES, { recursive: true });
await place('rendu');
const b = await playwright().chromium.launch(OPTIONS);
for (const id of ids) {
  const p = await b.newPage({ viewport: { width: 500, height: 360 } });
  try {
    await p.goto(`http://localhost:${port}/#${id.includes('.') ? id : `${id}.equipement`}`, { waitUntil: 'load' });
    await p.waitForFunction(() => window.viewer?.model && document.querySelector('#loading')?.hidden !== false, null, { timeout: 150000 });
    await p.waitForTimeout(800);
    const r = await p.evaluate(async ([images]) => {
      const w = window.viewer, root = w.model.root, R = w.renderer.constructor, W = 1200, H = 900;
      w.renderer.setAnimationLoop(null);
      const { Mesh, MeshBasicMaterial, Box3, Vector3, PerspectiveCamera, Scene, Color } = await import('/node_modules/.vite/deps/three.js').catch(() => import('three'));
      root.updateMatrixWorld(true);
      const liste = [], avant = [], image = { value: 0 };
      root.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) { if (o.isLine || o.isPoints || o.isSprite) { avant.push([o, o.material, o.visible]); o.visible = false; } return; }
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        avant.push([o, o.material, o.visible]);
        const mats = ms.map((m) => {
          const vitre = m.transparent && m.opacity < 0.95, n = liste.length + 1; liste.push([o, m]);
          const x = new MeshBasicMaterial({ side: m.side === 2 || vitre ? m.side : 2 }); x.visible = !vitre && m.visible !== false;
          const c = new Color((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255), deux = m.side === 2;
          x.onBeforeCompile = (s) => {
            s.uniforms.uN = { value: c }; s.uniforms.uD = { value: deux ? 1 : 0 }; s.uniforms.uImage = image;
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOeil;').replace('#include <project_vertex>', '#include <project_vertex>\nvOeil = mvPosition.xyz;');
            s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uN; uniform float uD, uImage; varying vec3 vOeil;').replace('#include <dithering_fragment>', `
              bool dos = !gl_FrontFacing && uD < 0.5;
              float gris = 0.2 + 0.6 * abs( normalize( cross( dFdx( vOeil ), dFdy( vOeil ) ) ).z );
              gl_FragColor = vec4( uImage > 0.5 ? ( dos ? vec3( 1.0, 0.0, 0.8 ) : vec3( gris ) ) : ( dos ? uN : vec3( 0.0 ) ), 1.0 );`);
          };
          x.customProgramCacheKey = () => 'envers'; return x;
        });
        o.material = Array.isArray(o.material) ? mats : mats[0];
      });
      const g = new R({ antialias: false, preserveDrawingBuffer: true }); g.setSize(W, H, false); g.setPixelRatio(1); g.outputColorSpace = 'srgb-linear'; g.setClearColor(0, 1);
      const box = new Box3().setFromObject(root), c = box.getCenter(new Vector3()), ray = box.getSize(new Vector3()).length() / 2, cam = new PerspectiveCamera(30, W / H, ray * 0.05, ray * 12), sc = new Scene();
      const parent = root.parent; sc.add(root);
      const cpt = new Map(), px = new Uint8Array(W * H * 4), gl = g.getContext(), cl = [];
      const vues = [[20, 12], [65, 12], [110, 12], [155, 12], [200, 12], [245, 12], [290, 12], [335, 12], [45, 55], [225, 55]];
      vues.forEach(([a, e], v) => {
        const x = (a * Math.PI) / 180, y = (e * Math.PI) / 180, d = ray / Math.sin((13 * Math.PI) / 180);
        cam.position.set(c.x + d * Math.cos(y) * Math.cos(x), c.y + d * Math.sin(y), c.z + d * Math.cos(y) * Math.sin(x)); cam.lookAt(c); cam.updateMatrixWorld();
        g.render(sc, cam); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0;
        for (let i = 0; i < px.length; i += 4) { const k = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2]; if (k) { n++; const q = cpt.get(k) || { n: 0, v: {} }; q.n++; q.v[v] = (q.v[v] || 0) + 1; cpt.set(k, q); } }
        if (images && n > 400) { image.value = 1; g.render(sc, cam); cl.push([v, n, g.domElement.toDataURL('image/png')]); image.value = 0; } // (gris : bien ; magenta : vu de dos)
      });
      parent?.add(root);
      const out = [...cpt].map(([k, q]) => {
        const [o, m] = liste[k - 1] || []; if (!o) return null;
        const bb = new Box3().setFromObject(o), s = bb.getSize(new Vector3()), t = bb.getCenter(new Vector3()); let rep = '', nom = [];
        for (let x = o; x && x !== root; x = x.parent) { if (x.userData?.ref && !rep) rep = x.userData.ref; if (x.name) nom.unshift(x.name); }
        return { n: q.n, v: q.v, rep, nom: nom.slice(-3).join('/') || o.type, mat: m.userData?.name || m.name || (m.color ? '#' + m.color.getHexString() : ''), tri: (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, t: [t.x, t.y, t.z].map((x) => +x.toFixed(2)), s: [s.x, s.y, s.z].map((x) => +x.toFixed(3)), geo: o.geometry.type };
      }).filter(Boolean).sort((x, y) => y.n - x.n);
      return { out, cl };
    }, [!!IMAGES]);
    const gros = r.out.filter((x) => x.n >= SEUIL), tot = r.out.reduce((s, x) => s + x.n, 0);
    console.log(`${id} : ${tot} pixels vus de dos, ${gros.length} pièces au-dessus de ${SEUIL}`);
    for (const x of gros.slice(0, Number(process.env.MAX || 25))) console.log(`  ${String(x.n).padStart(6)}  ${x.rep || '-'}  ${x.nom}  [${x.mat} ${x.geo} ${x.tri} tri]  en ${x.t.join(', ')}  taille ${x.s.join(' × ')}  vues ${Object.keys(x.v).join(',')}`);
    if (IMAGES) for (const [v, , u] of r.cl) writeFileSync(`${IMAGES}/${id}-envers-${v}.png`, Buffer.from(u.split(',')[1], 'base64'));
  } catch (e) { console.log('KO', id, e.message.slice(0, 300)); }
  await p.close();
}
await b.close(); process.exit(0);
