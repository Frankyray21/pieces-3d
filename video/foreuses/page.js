// Partie de l'export qui tourne dans la page (voir export.mjs).
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildProcedural } from '../../src/viewer/assembly.js';

const NEUFS = import.meta.glob('../../src/refonte/*/index.js');
const ANCIENS = import.meta.glob('../../src/models/*/index.js');

export async function exporter(eq, vue) {
  const mod = await (NEUFS[`../../src/refonte/${eq}/index.js`] || ANCIENS[`../../src/models/${eq}/index.js`])();
  const builders = mod.default;
  if (builders.preload) await builders.preload();
  const model = buildProcedural(builders, vue);
  model.root.updateMatrixWorld(true);
  // Descend dans les sous-assemblages : chaque pièce non décomposable devient un nœud.
  const pieces = [];
  const visite = (o, chemin, dir) => {
    if (o.userData.isAssembly && o.userData.parts?.length > 1) {
      const dedans = new Set(o.userData.parts);
      for (const p of o.userData.parts) {
        const e = p.userData.explode ? p.userData.explode.clone().transformDirection(o.matrixWorld) : dir;
        visite(p, [...chemin, p.userData.partRef], chemin.length ? dir : e);
      }
      const reste = o.children.filter((c) => !dedans.has(c));
      if (reste.length) pieces.push({ objs: reste, chemin: [...chemin, 'reste'], dir });
    } else pieces.push({ objs: [o], chemin, dir });
  };
  visite(model.root, [], null);
  const scene = new THREE.Scene();
  const info = { eq, vue, tris: 0, materiaux: [], pieces: [] };
  const mats = new Map();
  pieces.forEach((p) => {
    const parMat = new Map();
    for (const obj of p.objs) obj.traverseVisible((m) => {
      if (!m.isMesh || !m.geometry?.attributes.position) return;
      const liste = [].concat(m.material);
      const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      const n = src.attributes.position.count;
      const groupes = liste.length > 1 && src.groups.length ? src.groups : [{ start: 0, count: n, materialIndex: 0 }];
      const insts = m.isInstancedMesh ? Array.from({ length: m.count }, (_, i) => { const k = new THREE.Matrix4(); m.getMatrixAt(i, k); return k.premultiply(m.matrixWorld); }) : [m.matrixWorld];
      for (const g of groupes) {
        const mat = liste[g.materialIndex || 0];
        if (!mat || mat.visible === false) continue;
        const fin = Math.min(n, g.start + g.count);
        const geo = new THREE.BufferGeometry();
        for (const [nom, d] of [['position', 3], ['normal', 3], ['uv', 2]]) {
          const a = src.attributes[nom];
          const t = new Float32Array((fin - g.start) * d);
          if (a) for (let i = g.start, j = 0; i < fin; i++) { t[j++] = a.getX(i); t[j++] = a.getY(i); if (d > 2) t[j++] = a.getZ(i); }
          geo.setAttribute(nom, new THREE.BufferAttribute(t, d));
        }
        if (!src.attributes.normal) geo.computeVertexNormals();
        for (const M of insts) {
          const c = geo.clone().applyMatrix4(M);
          if (M.determinant() < 0) for (const a of Object.values(c.attributes)) {
            for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) {
              const x = a.array[(i + 1) * a.itemSize + k]; a.array[(i + 1) * a.itemSize + k] = a.array[(i + 2) * a.itemSize + k]; a.array[(i + 2) * a.itemSize + k] = x;
            }
          }
          if (!parMat.has(mat)) parMat.set(mat, []);
          parMat.get(mat).push(c);
        }
      }
    });
    if (!parMat.size) return;
    const boite = new THREE.Box3();
    const nd = new THREE.Group();
    nd.name = `p${String(info.pieces.length).padStart(4, '0')}`;
    for (const [mat, geos] of parMat) {
      const g = mergeGeometries(geos);
      g.computeBoundingBox(); boite.union(g.boundingBox);
      info.tris += g.attributes.position.count / 3;
      if (!mats.has(mat)) {
        const c = new THREE.MeshPhysicalMaterial({
          name: `m${mats.size}~${mat.name || ''}`, color: mat.color || 0xffffff, metalness: mat.metalness ?? 0, roughness: mat.roughness ?? 0.6,
          emissive: mat.emissive || 0, emissiveIntensity: mat.emissiveIntensity ?? 1, transparent: !!mat.transparent, opacity: mat.opacity ?? 1,
          clearcoat: mat.clearcoat || 0, side: mat.side, alphaTest: mat.alphaTest || 0,
        });
        const im = mat.map?.image;
        // Étiquettes et textures de couleur dessinées : gardées ; reliefs répétés : refaits dans Blender.
        if (im && (im.width || im.videoWidth)) c.map = mat.map;
        mats.set(mat, c);
        info.materiaux.push({ nom: c.name, couleur: c.color.getHexString(), metal: c.metalness, rug: c.roughness, op: c.opacity, map: !!c.map, taille: c.map ? [im.width, im.height] : null });
      }
      if (!mats.get(mat).map) g.deleteAttribute('uv');
      for (const a of [g.attributes.position, g.attributes.normal]) { const pas = a === g.attributes.normal ? 256 : 16384; for (let i = 0; i < a.array.length; i++) a.array[i] = Math.round(a.array[i] * pas) / pas; }
      nd.add(new THREE.Mesh(mergeVertices(g, 1e-5), mats.get(mat)));
    }
    scene.add(nd);
    info.pieces.push({ nom: nd.name, ref: p.chemin.join('/'), min: boite.min.toArray(), max: boite.max.toArray(), dir: p.dir ? p.dir.toArray() : null });
  });
  const buf = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
  const octets = new Uint8Array(buf);
  window.__morceau = async (a) => {
    const b = new Blob([octets.subarray(a, a + 24e6)]);
    return new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(b); });
  };
  return { taille: octets.length, info };
}
