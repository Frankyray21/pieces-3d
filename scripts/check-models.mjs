// Contrôle des modèles 3D procéduraux (exécuté dans Node, sans navigateur).
// Pour chaque assemblage du manuel : construit le modèle, vérifie que chaque
// ligne de la liste de pièces a un objet 3D (ou une pièce symétrique), et
// mesure la taille du modèle (maillages, triangles).
//
// Les trousses (« SEAL KIT », « REPLACEMENT KIT »…) et les lignes qui renvoient
// à un schéma ou à une liste électrique (documents du manuel) peuvent rester
// sans objet 3D.
// Pour un équipement modélisé en partie, seuls les assemblages qui ont un
// builder sont contrôlés.
//
// Quantités : avec --qty, chaque ligne doit avoir autant d'objets 3D que sa
// quantité (ou que extra.qty3d, quand le dessin du catalogue en montre un autre
// nombre). Avec --max-tris N, un modèle de plus de N triangles en propre (hors
// sous-assemblages insérés) est en échec.
//
// Usage : node scripts/check-models.mjs [--eq du311] [--qty] [--max-tris 150000] [--from P064] [F05 F08 ...]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';

const args = process.argv.slice(2);
const at = args.indexOf('--eq');
const eq = at >= 0 ? args.splice(at, 2)[1] : 'cubex-mri-5200';
const flag = (name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const value = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : null; };
const checkQty = flag('--qty');
const maxTris = Number(value('--max-tris')) || Infinity;
// --quality q : facettes allégées (vue d'ensemble du site), pour mesurer.
const quality = Number(value('--quality')) || 1;
// --from P064 : seulement les assemblages à partir de cette page (ordre des numéros).
const from = value('--from');
// Repères en double dans une liste : la 3D de la première ligne suffit (voir src/data/equipment.js).
// Modèle refait à neuf (src/refonte/<eq>/) s'il existe ; --ancien : celui de src/models/.
const refait = !flag('--ancien') && existsSync(new URL(`../src/refonte/${eq}/index.js`, import.meta.url));
const { default: builders } = await import(`../src/${refait ? 'refonte' : 'models'}/${eq}/index.js`);
if (builders.preload) await builders.preload();
const data = JSON.parse(readFileSync(new URL(`../public/equipment/${eq}/data.json`, import.meta.url), 'utf8'));
const only = args;
let partial = false;
const documents = new Set((data.documents || []).map((d) => d.id));
let failed = false;

// Brouillons : un fichier src/models/<eq>/parts/Pxxx.js présent sur le disque
// (même pas encore inscrit dans parts/index.js) remplace le builder du même
// numéro, pour les assemblages contrôlés et tous leurs sous-assemblages.
const partsDir = new URL(`../src/models/${eq}/parts/`, import.meta.url);
if (!refait && existsSync(partsDir)) {
  const want = new Set();
  const walk = (id) => {
    if (want.has(id) || !data.assemblies[id]) return;
    want.add(id);
    for (const r of data.assemblies[id].parts) if (r[4]?.link) walk(r[4].link);
  };
  (only.length ? only : Object.keys(data.assemblies)).forEach(walk);
  for (const f of readdirSync(partsDir)) {
    const id = f.slice(0, -3);
    if (!/^P\d{3}[A-Z0-9-]*\.js$/.test(f) || !want.has(id)) continue;
    try {
      builders[id] = (await import(new URL(f, partsDir))).default;
    } catch (err) {
      console.log(`✕ ${id} : parts/${f} ne se charge pas — ${err.message}`);
      failed = true;
    }
  }
}
partial = Object.keys(data.assemblies).some((id) => !builders[id]);

function stats(root, own = false) {
  let meshes = 0, tris = 0;
  root.traverse((o) => {
    // own : sans les sous-assemblages insérés (leurs triangles sont comptés chez eux).
    if (own && o !== root && o.userData.isAssembly) { o.traverse((c) => { c.userData._skip = true; }); }
    if (!o.isMesh || (own && o.userData._skip)) return;
    meshes++;
    const g = o.geometry;
    const n = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    tris += n * (o.isInstancedMesh ? o.count : 1);
  });
  return { meshes, tris: Math.round(tris) };
}

for (const [id, asm] of Object.entries(data.assemblies)) {
  if (only.length && !only.includes(id)) continue;
  if (from && id.localeCompare(from, 'en', { numeric: true }) < 0) continue;
  if (partial && !builders[id]) continue;
  let model;
  try {
    model = buildProcedural(builders, id, { quality });
  } catch (err) {
    console.log(`✕ ${id} : erreur de construction — ${err.stack.split('\n').slice(0, 3).join(' | ')}`);
    failed = true;
    continue;
  }
  if (!model) { console.log(`✕ ${id} : aucun builder`); failed = true; continue; }
  const missing = [];
  // Repère répété dans la liste : la ligne désigne la pièce de la première (comme src/data/equipment.js).
  const seenRef = new Set();
  const rows = asm.parts.map(([ref, , qty, desc, extra = {}]) => {
    const r = { ref: String(ref), qty, desc, ...extra };
    if (seenRef.has(r.ref)) r.same = r.same || r.ref;
    seenRef.add(r.ref);
    return r;
  });
  const known = new Set(rows.map((r) => r.ref));
  // Ensemble (groupe explicite ou plage « 1-5 », « B,2-14 ») : au moins une de ses pièces en 3D.
  const members = (r) => {
    if (r.group) return r.group;
    if (!/^(?:[A-Z]|\d+[A-Z]?)(?:[-,]\d+[A-Z]?)+$/.test(r.ref)) return null;
    const out = [];
    for (const tok of r.ref.split(',')) {
      const n = tok.split('-');
      if (n.length === 2 && /^\d+$/.test(n[0]) && /^\d+$/.test(n[1])) {
        for (let k = +n[0]; k <= +n[1]; k++) out.push(String(k));
        for (const x of known) { const m = /^(\d+)[A-Z]$/.exec(x); if (m && +m[1] >= +n[0] && +m[1] <= +n[1]) out.push(x); }
      } else out.push(...n);
    }
    return out.filter((x) => known.has(x) && x !== r.ref);
  };
  for (const r of rows) {
    // Lignes sans objet propre : sans 3D (clé, option non dessinée), entrée de table
    // des matières, trousse, renvoi à un document ; une ligne répétée désigne la première.
    // Quantité 0 : pièce de rechange ou option non montée sur la machine.
    if (r.no3d || r.index || r.qty === 0 || /\bKIT\b/i.test(r.desc) || documents.has(r.link)) continue;
    const target = r.mirrorOf || r.same || r.ref;
    if (model.refs.has(target)) continue;
    const m = members(r);
    if (m?.length && m.some((x) => model.refs.has(x))) continue;
    if (!missing.includes(r.ref)) missing.push(r.ref);
  }
  // Quantités : objets 3D du repère comparés à la quantité de la liste (lignes simples).
  const qtyOff = [];
  if (checkQty) {
    for (const r of rows) {
      // Unité autre que la pièce (longueur de câble en pouces, volume…) : pas un nombre d'objets.
      if (r.no3d || r.index || r.same || r.mirrorOf || r.group || r.uom || /\bKIT\b/i.test(r.desc) || documents.has(r.link)) continue;
      const want = r.qty3d ?? (/^\d+$/.test(String(r.qty ?? '').trim()) ? +r.qty : null);
      const got = model.refs.get(r.ref)?.length;
      if (want == null || !got || got === want) continue;
      qtyOff.push(`${r.ref} (${want} listé${want > 1 ? 's' : ''}, ${got} en 3D)`);
    }
  }
  const extra = [...model.refs.keys()].filter((k) => !rows.some((r) => r.ref === k));
  const nan = [];
  model.root.updateMatrixWorld(true);
  model.parts.forEach((p) => {
    const b = new THREE.Box3().setFromObject(p);
    if (!Number.isFinite(b.min.x) || !Number.isFinite(b.max.y)) nan.push(p.userData.partRef);
  });
  // Place de repos : le visualiseur remet chaque pièce d'un assemblage à userData.basePos, posée à la fin de sa
  // construction (Viewer._restPos). Une pièce de sous-assemblage déplacée ensuite sans mettre basePos à jour s'affiche
  // donc ailleurs que dans ce modèle (boyaux à côté de leurs raccords, par exemple).
  const ailleurs = new Map();
  model.root.traverse((node) => {
    if (!node.userData.isAssembly) return;
    for (const p of node.userData.parts || []) {
      const q = p.userData?.basePos;
      if (!q || !p.parent?.userData.isAssembly) continue;
      const mm = Math.hypot(q.x - p.position.x, q.y - p.position.y, q.z - p.position.z) * 1000;
      if (mm < 0.1) continue;
      const nom = [];
      for (let o = p; o; o = o.parent) if (o.userData.partRef) nom.unshift(o.userData.partRef);
      ailleurs.set(nom.join('/'), Math.max(mm, ailleurs.get(nom.join('/')) || 0));
    }
  });
  const s = stats(model.root);
  const size = new THREE.Box3().setFromObject(model.root).getSize(new THREE.Vector3());
  const heavy = maxTris < Infinity && stats(model.root, true).tris > maxTris;
  const ok = !missing.length && !extra.length && !nan.length && !ailleurs.size && !qtyOff.length && !heavy;
  if (!ok) failed = true;
  console.log(`${ok ? '✓' : '✕'} ${id} : ${model.parts.length} objets, ${s.meshes} maillages, ${s.tris.toLocaleString('fr-CA')} triangles, ` +
    `taille ${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)} m` +
    `${missing.length ? ` — SANS 3D : ${missing.join(', ')}` : ''}${extra.length ? ` — repères inconnus : ${extra.join(', ')}` : ''}${nan.length ? ` — boîtes invalides : ${nan.join(', ')}` : ''}` +
    `${ailleurs.size ? ` — affichées ailleurs (basePos) : ${[...ailleurs].map(([k, mm]) => `${k} (${mm.toFixed(0)} mm)`).join(', ')}` : ''}` +
    `${qtyOff.length ? ` — quantités : ${qtyOff.join(', ')}` : ''}${heavy ? ` — plus de ${maxTris.toLocaleString('fr-CA')} triangles` : ''}`);
}
process.exit(failed ? 1 : 0);
