// GLB du catalogue (public/equipment/<id>/modele.glb) à partir de l'export brut d'une page autonome
// (tools/compresseur-r55, tools/surcompresseur : `await window.__scene.exportGLB()` avec l'adresse ?neuve).
// usage : node tools/glb-catalogue.mjs <brut.glb> <glb du catalogue actuel> <sortie.glb>
// - un nœud par pièce (noms gardés) ; dans une pièce, un seul maillage par matière (moins d'appels de dessin) ;
// - sommets soudés, positions int16, normales int8, compression EXT_meshopt_compression (encodeur ci-dessous) ;
// - matières et textures reprises telles quelles du GLB actuel, par leur nom : une retouche de texture faite dans
//   ce fichier n'est jamais perdue. Une matière nouvelle ne peut être qu'une couleur unie.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const [brut, actuel, sortie] = process.argv.slice(2);
if (!sortie) throw new Error('usage : node tools/glb-catalogue.mjs <brut.glb> <actuel.glb> <sortie.glb>');

function lire(chemin) {
  const b = readFileSync(chemin), n = b.readUInt32LE(12);
  return { json: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(28 + n) };
}
function ecrire(json, bin) {
  let t = Buffer.from(JSON.stringify(json));
  t = Buffer.concat([t, Buffer.alloc((4 - t.length % 4) % 4, 0x20)]);
  bin = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4)]);
  const e = Buffer.alloc(20), f = Buffer.alloc(8);
  e.writeUInt32LE(0x46546c67, 0); e.writeUInt32LE(2, 4); e.writeUInt32LE(28 + t.length + bin.length, 8);
  e.writeUInt32LE(t.length, 12); e.writeUInt32LE(0x4e4f534a, 16);
  f.writeUInt32LE(bin.length, 0); f.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([e, t, f, bin]);
}

// ---------- Encodeur meshopt (format de l'extension EXT_meshopt_compression, annexe A) ----------
function encodeAttributs(src, n, pas) {
  const out = [0xa0], bloc = Math.min(Math.floor(8192 / pas) & ~15, 256);
  let prec = src.subarray(0, pas);
  for (let d = 0; d < n; d += bloc) {
    const m = Math.min(bloc, n - d), groupes = Math.ceil(m / 16);
    for (let k = 0; k < pas; k++) {
      const z = new Uint8Array(groupes * 16);
      let p = prec[k];
      for (let i = 0; i < m; i++) { const v = src[(d + i) * pas + k], s = ((v - p) << 24) >> 24; z[i] = (s << 1) ^ (s >> 7); p = v; }
      const tete = new Uint8Array(Math.ceil(groupes / 4)), corps = [];
      for (let g = 0; g < groupes; g++) {
        const q = z.subarray(g * 16, g * 16 + 16), gros = (s) => q.reduce((a, v) => a + (v >= s ? 1 : 0), 0);
        const taille = [q.some((v) => v) ? 99 : 0, 4 + gros(3), 8 + gros(15), 16];
        const mode = taille.indexOf(Math.min(...taille));
        tete[g >> 2] |= mode << ((g & 3) * 2);
        if (mode === 1 || mode === 2) {
          const bits = mode * 2, s = (1 << bits) - 1, par = 8 / bits;
          for (let i = 0; i < 16; i += par) { let o = 0; for (let j = 0; j < par; j++) o = (o << bits) | Math.min(q[i + j], s); corps.push(o); }
          for (const v of q) if (v >= s) corps.push(v);
        } else if (mode === 3) corps.push(...q);
      }
      for (const v of tete) out.push(v);
      for (const v of corps) out.push(v);
    }
    prec = src.subarray((d + m - 1) * pas, (d + m) * pas);
  }
  for (let i = pas; i < 32; i++) out.push(0);
  out.push(...src.subarray(0, pas));
  return Uint8Array.from(out);
}
function encodeIndices(idx) {
  const out = [0xd1], dern = [0, 0];
  for (const v of idx) {
    const c = Math.abs(v - dern[0]) <= Math.abs(v - dern[1]) ? 0 : 1, d = v - dern[c];
    let e = ((((d << 1) ^ (d >> 31)) << 1) | c) >>> 0;
    do { out.push((e & 127) | (e > 127 ? 128 : 0)); e >>>= 7; } while (e);
    dern[c] = v;
  }
  out.push(0, 0, 0, 0);
  return Uint8Array.from(out);
}

// ---------- Lecture du brut (sans images) ----------
const b = lire(brut), a = lire(actuel);
const nu = structuredClone(b.json);
delete nu.images; delete nu.textures; delete nu.samplers;
for (const m of nu.materials) {
  const p = m.pbrMetallicRoughness ?? {};
  delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture;
}
await MeshoptDecoder.ready;
const buf = ecrire(nu, b.bin);
const scene = (await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '')).scene;
scene.updateMatrixWorld(true);
let racine = scene; while (racine.children.length === 1) racine = racine.children[0];

// ---------- Matières et textures du GLB actuel ----------
const morceaux = []; let pos = 0;
const ajoute = (u8) => { const off = pos; const r = Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength); morceaux.push(r); pos += r.length; const c = (4 - pos % 4) % 4; if (c) { morceaux.push(Buffer.alloc(c)); pos += c; } return off; };
const g = { asset: { version: '2.0', generator: 'pieces-3d tools/glb-catalogue.mjs' },
  extensionsUsed: ['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }],
  nodes: [], meshes: [], accessors: [], bufferViews: [], materials: a.json.materials, textures: a.json.textures, samplers: a.json.samplers,
  images: a.json.images.map((im) => { const v = a.json.bufferViews[im.bufferView], o = v.byteOffset ?? 0;
    return { ...im, bufferView: g_vue({ buffer: 0, byteOffset: ajoute(a.bin.subarray(o, o + v.byteLength)), byteLength: v.byteLength }) }; }) };
g.extensionsRequired = g.extensionsUsed;
function g_vue(v) { (globalThis.__v ??= []).push(v); return globalThis.__v.length - 1; }
g.bufferViews = globalThis.__v;
let repli = 0;
const verif = [];
function vueComprimee(octets, n, pas, mode, cible) {
  const c = mode === 'INDICES' ? encodeIndices(new Uint32Array(octets.buffer, octets.byteOffset, n)) : encodeAttributs(octets, n, pas);
  const essai = new Uint8Array(n * pas);
  MeshoptDecoder.decodeGltfBuffer(essai, n, pas, c, mode);
  if (Buffer.compare(Buffer.from(essai), Buffer.from(octets))) throw new Error('compression : relecture différente');
  verif.push(c.length);
  const v = g_vue({ buffer: 1, byteOffset: repli, byteLength: n * pas, target: cible, ...(mode === 'INDICES' ? {} : { byteStride: pas }),
    extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: ajoute(c), byteLength: c.length, byteStride: pas, count: n, mode } } });
  repli += Math.ceil(n * pas / 4) * 4;
  return v;
}
const acc = (o) => g.accessors.push(o) - 1;
const matiere = (m) => {
  let i = g.materials.findIndex((x) => x.name === m.name);
  if (i < 0) {
    const s = b.json.materials.find((x) => x.name === m.name);
    if (JSON.stringify(s).includes('Texture"')) throw new Error(`matière texturée absente du GLB actuel : ${m.name}`);
    console.log('matière nouvelle :', m.name); i = g.materials.push(s) - 1;
  }
  return i;
};

// ---------- Pièces ----------
const enfants = []; let tri = 0, som = 0;
const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3();
for (const piece of racine.children) {
  const parMat = new Map();
  inv.copy(piece.matrixWorld).invert();
  piece.traverse((o) => { if (o.isMesh) { const k = matiere(o.material); if (!parMat.has(k)) parMat.set(k, []); parMat.get(k).push(o); } });
  const ids = [];
  for (const [mat, objets] of parMat) {
    const P = [], N = [], U = [], idx = [], vus = new Map(), v = new THREE.Vector3();
    for (const o of objets) {
      const q = o.geometry, ap = q.attributes.position, an = q.attributes.normal, au = q.attributes.uv;
      M.multiplyMatrices(inv, o.matrixWorld); N3.getNormalMatrix(M);
      const n = q.index ? q.index.count : ap.count;
      const t = [];
      for (let i = 0; i < n; i++) {
        const j = q.index ? q.index.getX(i) : i;
        v.fromBufferAttribute(ap, j).applyMatrix4(M); const p = v.toArray().map((x) => Math.round(x * 5000));
        v.fromBufferAttribute(an, j).applyMatrix3(N3).normalize(); const nn = v.toArray().map((x) => Math.round(x * 127));
        const uv = au ? [Math.round(au.getX(j) * 2048), Math.round(au.getY(j) * 2048)] : [0, 0];
        const cle = `${p}|${nn}|${uv}`;
        let k = vus.get(cle);
        if (k === undefined) { k = P.length / 3; vus.set(cle, k); P.push(...p); N.push(...nn); U.push(...uv); }
        t.push(k);
        if (t.length === 3) { if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) idx.push(...t); t.length = 0; }
      }
    }
    const n = P.length / 3; if (!idx.length) continue;
    const min = [0, 1, 2].map((k) => { let m = Infinity; for (let i = k; i < P.length; i += 3) m = Math.min(m, P[i]); return m / 5000; });
    const max = [0, 1, 2].map((k) => { let m = -Infinity; for (let i = k; i < P.length; i += 3) m = Math.max(m, P[i]); return m / 5000; });
    const c = min.map((x, k) => (x + max[k]) / 2), e = Math.max(...min.map((x, k) => max[k] - x)) / 2 || 1;
    const ip = new Int16Array(n * 4), nb = new Int8Array(n * 4), fu = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { ip[i * 4 + k] = Math.round((P[i * 3 + k] / 5000 - c[k]) / e * 32767); nb[i * 4 + k] = N[i * 3 + k]; }
      fu[i * 2] = U[i * 2] / 2048; fu[i * 2 + 1] = U[i * 2 + 1] / 2048;
    }
    const oct = (x) => new Uint8Array(x.buffer);
    const lim = (k, f) => [0, 1, 2].map((d) => { let m = ip[d]; for (let i = 0; i < n; i++) m = f(m, ip[i * 4 + d]); return m; });
    const attributes = {
      POSITION: acc({ type: 'VEC3', componentType: 5122, normalized: true, count: n, bufferView: vueComprimee(oct(ip), n, 8, 'ATTRIBUTES', 34962), min: lim(0, Math.min), max: lim(0, Math.max) }),
      NORMAL: acc({ type: 'VEC3', componentType: 5120, normalized: true, count: n, bufferView: vueComprimee(oct(nb), n, 4, 'ATTRIBUTES', 34962) }),
      TEXCOORD_0: acc({ type: 'VEC2', componentType: 5126, count: n, bufferView: vueComprimee(oct(fu), n, 8, 'ATTRIBUTES', 34962) }),
    };
    const indices = acc({ type: 'SCALAR', componentType: 5125, count: idx.length, bufferView: vueComprimee(oct(Uint32Array.from(idx)), idx.length, 4, 'INDICES', 34963) });
    const mesh = g.meshes.push({ primitives: [{ attributes, indices, material: mat, mode: 4 }] }) - 1;
    ids.push(g.nodes.push({ mesh, translation: c, scale: [e, e, e], extras: { partId: piece.name, mat: g.materials[mat].name.replace('M_', '') } }) - 1);
    tri += idx.length / 3; som += n;
  }
  enfants.push(g.nodes.push({ name: piece.name, children: ids }) - 1);
}
const r = racine;
g.nodes.push({ name: r.name, translation: r.position.toArray(), scale: r.scale.toArray(), children: enfants });
g.scenes[0].nodes = [g.nodes.length - 1];
g.buffers = [{ byteLength: Math.ceil(pos / 4) * 4 }, { byteLength: repli, extensions: { EXT_meshopt_compression: { fallback: true } } }];
const fin = ecrire(g, Buffer.concat(morceaux));
writeFileSync(sortie, fin);
console.log(`${sortie} : ${enfants.length} pièces, ${g.meshes.length} maillages, ${tri} triangles, ${som} sommets, ${(fin.length / 1024).toFixed(0)} Ko (géométrie ${(verif.reduce((x, y) => x + y, 0) / 1024).toFixed(0)} Ko)`);
