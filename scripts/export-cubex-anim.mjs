// Exporte la Cubex MRI 5200 entière (vue générale F04) animée en glTF binaire (.glb) pour Unreal Engine :
// un maillage à squelette (un os par corps mobile du mât) et une séquence « Devisser_Tige » qui joue
// l'animation du site (src/anim/cubex-mat.js) : joint du saver sub cassé, remontée du train d'une tige, rotation
// inverse de la tête et de la tige du haut, joint libéré. Même repère que l'export statique de F04
// (mètres, Y vers le haut, X vers l'avant) : le modèle animé se pose à la place de cubex_F04.
//
// Usage : node scripts/export-cubex-anim.mjs [sortie.glb] [--fps 30] [--metal-max 0.3] [--qualite 0.5] [--usure]
// --usure : ajoute les données d'usure (src/viewer/usure.js) en canaux UV pour le matériau M_Usure_Cubex d'Unreal :
//   UV0 = distances (m) aux arêtes vives convexes a, b ; UV1 = distance c, hauteur au-dessus du sol (m) ;
//   UV2 = type (0 peinture, 1 acier nu, 2 caoutchouc), graisse (0 à 1) ; UV3 = frottement (chenilles), 0.
// --qualite : finesse des facettes (1 = celle du site ; 0,5 allège le maillage pour le jeu).
// Écrit aussi sortie.json (os, séquence, étapes).
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildProcedural } from '../src/viewer/assembly.js';
import builders from '../src/models/cubex-mri-5200/index.js';
import { ajusterMat, animerMat, DUREE, ETAPES } from '../src/anim/cubex-mat.js';
import { usureCubex } from '../src/viewer/usure.js';

globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then((b) => { this.result = b; this.onloadend?.(); }); }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((b) => { this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`; this.onloadend?.(); });
  }
};

const args = process.argv.slice(2);
const fi = args.indexOf('--fps');
const fps = fi >= 0 ? Number(args.splice(fi, 2)[1]) : 30;
const mi = args.indexOf('--metal-max');
const metalMax = mi >= 0 ? Number(args.splice(mi, 2)[1]) : 1;
const qi = args.indexOf('--qualite');
const qualite = qi >= 0 ? Number(args.splice(qi, 2)[1]) : 1;
const ui = args.indexOf('--usure');
const usure = ui >= 0;
if (usure) args.splice(ui, 1);
const out = args[0] || 'cubex-devissage.glb';

const model = buildProcedural(builders, 'F04', { quality: qualite });
const root = model.root;
const mat14 = root.userData.parts.find((p) => p.userData.partRef === 'F14');
if (!mat14) throw new Error('mât F14 introuvable dans F04');
const anim = animerMat(mat14);
const C = anim.corps;
ajusterMat(mat14, C, anim.extra);
anim.poser(0);
root.updateMatrixWorld(true);
if (usure) usureCubex(root);

// ---------------------------------------------------------------- corps → os

const OS = [
  { name: 'Cubex', rep: null },
  { name: 'Table_G', rep: C.bascule.find((b) => b.s > 0).p, membres: C.bascule.filter((b) => b.s > 0).map((b) => b.p) },
  { name: 'Table_D', rep: C.bascule.find((b) => b.s < 0).p, membres: C.bascule.filter((b) => b.s < 0).map((b) => b.p) },
  { name: 'Verin_Table_G', rep: C.verins.find((v) => v.s > 0).p },
  { name: 'Verin_Table_D', rep: C.verins.find((v) => v.s < 0).p },
  { name: 'Chariot', rep: C.chariot[0].p, membres: [...C.chariot.map((c) => c.p), C.fut] },
  { name: 'Saver_Sub', rep: C.saver },
  { name: 'Tige_Haut', rep: C.haut },
  { name: 'Tige_Bas', rep: C.bas },
];
const owner = new Map();
OS.forEach((b, i) => { for (const o of b.membres || (b.rep ? [b.rep] : [])) owner.set(o, i); });
// Le saver sub est dans la tête (chariot) : il garde son propre os (le plus proche ancêtre gagne).
const boneOf = (o) => { for (let p = o; p; p = p.parent) if (owner.has(p)) return owner.get(p); return 0; };
const visible = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

const sansEchelle = (m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); return new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)); };
const M0 = OS.map((b) => (b.rep ? b.rep.matrixWorld.clone() : new THREE.Matrix4()));
const REPOS = M0.map(sansEchelle); // place de chaque os à t = 0 (sans échelle)

// ---------------------------------------------------------------- maillage pondéré (un os par sommet)

const sections = new Map();
const section = (material) => {
  const key = material.name || material.uuid;
  if (!sections.has(key)) sections.set(key, { material, position: [], normal: [], index: [], joints: [], uv: [[], [], [], []], count: 0 });
  return sections.get(key);
};
const usage = new Map();
const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
let tris = 0;
root.traverse((o) => {
  if (!o.isMesh || !visible(o)) return;
  const b = boneOf(o);
  const g = o.geometry.attributes.normal ? o.geometry : o.geometry.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const s = section(Array.isArray(o.material) ? o.material[0] : o.material);
  const pos = g.attributes.position, nor = g.attributes.normal;
  nm.getNormalMatrix(o.matrixWorld);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
    n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
    s.position.push(v.x, v.y, v.z);
    s.normal.push(n.x, n.y, n.z);
    s.joints.push(b, 0, 0, 0);
  }
  if (usure) {
    const a = g.attributes.aUsure, mt = Array.isArray(o.material) ? o.material[0] : o.material;
    const r = mt.userData.fin?.usure?.v || [0, 0, 0, 1];
    const libre = !a || !mt.userData.usee;   // pas d'usure (lampes, verre) : loin de toute arête, très haut
    for (let i = 0; i < pos.count; i++) {
      const d = (c) => (libre ? 2 : a.getComponent(i, c) * 2);
      s.uv[0].push(d(0), d(1));
      s.uv[1].push(d(2), libre ? 8 : a.getComponent(i, 3) * 8);
      s.uv[2].push(libre ? -1 : r[0], r[1]);
      s.uv[3].push(r[2], 0);
    }
  }
  if (g.index) for (let i = 0; i < g.index.count; i++) s.index.push(s.count + g.index.getX(i));
  else for (let i = 0; i < pos.count; i++) s.index.push(s.count + i);
  s.count += pos.count;
  tris += (g.index ? g.index.count : pos.count) / 3;
  usage.set(b, (usage.get(b) || 0) + pos.count);
});

const geometry = new THREE.BufferGeometry();
const materials = [];
const P = [], N = [], I = [], Jn = [], W = [], UV = [[], [], [], []];
let base = 0, start = 0;
const ranges = [];
for (const s of sections.values()) {
  ranges.push({ base, count: s.count });
  geometry.addGroup(start, s.index.length, materials.length);
  // Matériaux en couleurs seules (les textures procédurales du site ne s'exportent pas hors navigateur).
  const mt = Object.assign(s.material.clone(), { name: s.material.name });
  if (mt.metalness > metalMax) mt.metalness = metalMax;
  for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap']) if (k in mt) mt[k] = null;
  materials.push(mt);
  for (const x of s.position) P.push(x);
  for (const x of s.normal) N.push(x);
  for (const x of s.joints) Jn.push(x);
  if (usure) for (let c = 0; c < 4; c++) for (const x of s.uv[c]) UV[c].push(x);
  for (let k = 0; k < s.count; k++) W.push(1, 0, 0, 0);
  for (const i of s.index) I.push(base + i);
  base += s.count; start += s.index.length;
}
geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
geometry.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
if (usure) ['uv', 'uv1', 'uv2', 'uv3'].forEach((k, c) => geometry.setAttribute(k, new THREE.Float32BufferAttribute(UV[c], 2)));
geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Jn, 4));
geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4));
geometry.setIndex(new THREE.Uint32BufferAttribute(I, 1));

/**
 * L'exportateur fait partager à toutes les sections les mêmes tableaux de sommets : un logiciel qui importe chaque
 * section à part (Unreal) recopierait tous les sommets pour chacune. Chaque section reçoit ici ses propres accesseurs,
 * limités à ses sommets (contigus), et ses indices sont ramenés à ce début.
 */
function compact(glb, ranges) {
  const dv = new DataView(glb);
  const jsonLen = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, jsonLen)));
  const binStart = 20 + jsonLen + 8, binLen = dv.getUint32(20 + jsonLen, true);
  const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const at = (acc) => binStart + (json.bufferViews[acc.bufferView].byteOffset || 0) + (acc.byteOffset || 0);
  const prims = json.meshes[0].primitives;
  if (prims.length !== ranges.length) throw new Error('sections et matériaux ne correspondent pas');
  const shared = new Set();
  prims.forEach((pr, k) => {
    const { base, count } = ranges[k];
    for (const [name, id] of Object.entries(pr.attributes)) {
      shared.add(id);
      const a = { ...json.accessors[id] };
      a.byteOffset = (a.byteOffset || 0) + base * SIZE[a.type] * BYTES[a.componentType];
      a.count = count;
      delete a.min; delete a.max;
      if (name === 'POSITION') {
        const o = at(a), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) { const x = dv.getFloat32(o + (i * 3 + c) * 4, true); if (x < min[c]) min[c] = x; if (x > max[c]) max[c] = x; }
        a.min = min; a.max = max;
      }
      pr.attributes[name] = json.accessors.push(a) - 1;
    }
    const ia = json.accessors[pr.indices];
    if (ia.componentType !== 5125) throw new Error('indices attendus sur 32 bits');
    const o = at(ia);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < ia.count; i++) { const x = dv.getUint32(o + i * 4, true) - base; dv.setUint32(o + i * 4, x, true); if (x < lo) lo = x; if (x > hi) hi = x; }
    if (lo < 0 || hi >= count) throw new Error(`section ${k} : indices hors de ses sommets`);
    if (ia.min) { ia.min = [lo]; ia.max = [hi]; }
  });
  // Les accesseurs partagés ne servent plus : retirés, les autres renumérotés partout où ils sont cités.
  const map = new Map();
  json.accessors = json.accessors.filter((acc, id) => { if (shared.has(id)) return false; map.set(id, map.size); return true; });
  for (const pr of prims) {
    pr.indices = map.get(pr.indices);
    for (const name of Object.keys(pr.attributes)) pr.attributes[name] = map.get(pr.attributes[name]);
  }
  for (const sk of json.skins || []) if (sk.inverseBindMatrices !== undefined) sk.inverseBindMatrices = map.get(sk.inverseBindMatrices);
  for (const an of json.animations || []) for (const sm of an.samplers) { sm.input = map.get(sm.input); sm.output = map.get(sm.output); }
  let text = JSON.stringify(json);
  while (new TextEncoder().encode(text).length % 4) text += ' ';
  const jb = new TextEncoder().encode(text);
  const outBuf = new ArrayBuffer(12 + 8 + jb.length + 8 + binLen), o = new DataView(outBuf), u8 = new Uint8Array(outBuf);
  o.setUint32(0, 0x46546c67, true); o.setUint32(4, 2, true); o.setUint32(8, outBuf.byteLength, true);
  o.setUint32(12, jb.length, true); o.setUint32(16, 0x4e4f534a, true); u8.set(jb, 20);
  o.setUint32(20 + jb.length, binLen, true); o.setUint32(24 + jb.length, 0x004e4942, true);
  u8.set(new Uint8Array(glb, binStart, binLen), 28 + jb.length);
  return outBuf;
}

// ---------------------------------------------------------------- squelette (os à plat sous « Cubex »)

const nodes = OS.map((b) => Object.assign(new THREE.Bone(), { name: b.name }));
OS.forEach((b, i) => {
  if (i) nodes[0].add(nodes[i]);
  REPOS[i].decompose(nodes[i].position, nodes[i].quaternion, nodes[i].scale);
});
const scene = new THREE.Scene();
scene.name = 'Cubex_Devisser_Tige';
scene.add(nodes[0]);
const mesh = new THREE.SkinnedMesh(geometry, materials);
mesh.name = 'Cubex_MRI5200';
scene.add(mesh);
scene.updateMatrixWorld(true);
mesh.bind(new THREE.Skeleton(nodes));

// ---------------------------------------------------------------- séquence

const frames = Math.round(DUREE * fps);
const times = Array.from({ length: frames + 1 }, (_, k) => k / fps);
const data = OS.map(() => ({ p: [], q: [], s: [], moved: false, scaled: false }));
const lastQ = OS.map(() => new THREE.Quaternion());
const inv0 = M0.map((m) => m.clone().invert());
const mW = new THREE.Matrix4();
for (const t of times) {
  anim.poser(Math.min(t, DUREE));
  root.updateMatrixWorld(true);
  OS.forEach((b, i) => {
    if (!i) return;
    mW.copy(b.rep.matrixWorld).multiply(inv0[i]).multiply(REPOS[i]);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    mW.decompose(p, q, s);
    if (q.dot(lastQ[i]) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    lastQ[i].copy(q);
    const d = data[i];
    d.p.push(p.x, p.y, p.z); d.q.push(q.x, q.y, q.z, q.w); d.s.push(s.x, s.y, s.z);
    if (p.distanceTo(nodes[i].position) > 1e-6 || q.angleTo(nodes[i].quaternion) > 1e-6) d.moved = true;
    if (Math.abs(s.x - 1) + Math.abs(s.y - 1) + Math.abs(s.z - 1) > 1e-5) d.scaled = true;
  });
}
const tracks = [];
OS.forEach((b, i) => {
  const d = data[i];
  if (d.moved) {
    tracks.push(new THREE.VectorKeyframeTrack(`${b.name}.position`, times, d.p));
    tracks.push(new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, times, d.q));
  }
  if (d.scaled) tracks.push(new THREE.VectorKeyframeTrack(`${b.name}.scale`, times, d.s));
});
const clip = new THREE.AnimationClip('Devisser_Tige', DUREE, tracks);
anim.poser(0);
root.updateMatrixWorld(true);

const glb = compact(await new GLTFExporter().parseAsync(scene, { binary: true, animations: [clip], onlyVisible: true }), ranges);
writeFileSync(out, Buffer.from(glb));
writeFileSync(out.replace(/\.glb$/, '.json'), JSON.stringify({
  source: 'Cubex MRI 5200, vue générale F04 (mât F14, tables F15, chariot F16, tête F18) + tiges de 3 1/2 po x 5 pi',
  unite: 'mètre, Y vers le haut, X vers l\'avant (même repère que cubex_F04)', fps, duree: DUREE,
  triangles: Math.round(tris), sommets: base, materiaux: materials.map((m) => m.name),
  os: OS.map((b, i) => ({ nom: b.name, sommets: usage.get(i) || 0, anime: data[i].moved || data[i].scaled })),
  sequence: 'Devisser_Tige', etapes: ETAPES,
}, null, 1));
console.log(`${out} : ${(glb.byteLength / 1e6).toFixed(1)} Mo, ${Math.round(tris)} triangles, ${base} sommets, ${materials.length} matériaux, ${OS.length} os, ${frames + 1} images`);
for (const [i, b] of OS.entries()) console.log(`  ${b.name} : ${usage.get(i) || 0} sommets${data[i].moved ? ', animé' : ''}${data[i].scaled ? ', échelle' : ''}`);
