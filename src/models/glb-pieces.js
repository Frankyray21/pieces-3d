// Modèles 3D tirés d'un GLB dont chaque nœud de premier niveau est une pièce de la liste (équipements simulés du
// jeu Chantier Cubex : compresseur R-55, surcompresseur R-55 Booster). Le GLB est bâti par les pages autonomes
// (tools/compresseur-r55, tools/surcompresseur) avec l'adresse ?neuve : machine neuve et un peu sale, textures PBR
// dessinées (peinture intacte, voile de poussière, un peu de boue en bas). Voir docs/equipements-simules.md.
//
// modeleGlb(url, pieces, view) → builders { preload, P01 } :
//   url    : chemin du GLB sous public/ (ex. 'equipment/compresseur-r55/modele.glb') ;
//   pieces : [[repère, nom du nœud, [dx, dy, dz] éclaté en pouces]] ;
//   view   : options de la vue (direction de la caméra…) ;
//   habille(pièce, nom) : facultatif, change l'aspect d'une pièce de la copie (le GLB en mémoire reste intact).
// Dans Node (scripts/check-models.mjs), le GLB est lu sur le disque sans ses textures (pas d'images hors navigateur).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const IN = 0.0254;
const cache = new Map();
const NAVIGATEUR = typeof window !== 'undefined' && typeof document !== 'undefined';

/** GLB sans images ni textures (lecture dans Node). */
function sansTextures(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const lenJ = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + lenJ)));
  delete json.images; delete json.textures; delete json.samplers;
  for (const m of json.materials || []) {
    const p = m.pbrMetallicRoughness || {};
    delete p.baseColorTexture; delete p.metallicRoughnessTexture;
    delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture;
  }
  json.extensionsUsed = (json.extensionsUsed || []).filter((e) => e !== 'EXT_texture_webp');
  json.extensionsRequired = (json.extensionsRequired || []).filter((e) => e !== 'EXT_texture_webp');
  let txt = new TextEncoder().encode(JSON.stringify(json));
  const pad = (4 - (txt.length % 4)) % 4;
  if (pad) { const t = new Uint8Array(txt.length + pad); t.set(txt); t.fill(0x20, txt.length); txt = t; }
  const reste = buf.subarray(20 + lenJ);
  const out = new Uint8Array(20 + txt.length + reste.length);
  const o = new DataView(out.buffer);
  out.set(buf.subarray(0, 12));
  o.setUint32(8, out.length, true);
  o.setUint32(12, txt.length, true);
  o.setUint32(16, 0x4e4f534a, true);
  out.set(txt, 20);
  out.set(reste, 20 + txt.length);
  return out.buffer;
}

export function chargeGlb(url) {
  if (!cache.has(url)) {
    cache.set(url, (async () => {
      await MeshoptDecoder.ready;
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      if (NAVIGATEUR) return (await loader.loadAsync(url)).scene;
      const { readFileSync } = await import('node:fs');
      const buf = readFileSync(new URL(`../../public/${url}`, import.meta.url));
      return (await loader.parseAsync(sansTextures(new Uint8Array(buf)), '')).scene;
    })().catch((err) => { cache.delete(url); throw err; })); // échec (réseau coupé) : redemandé à la prochaine ouverture
  }
  return cache.get(url);
}

export function modeleGlb(url, pieces, view = {}, { habille = null } = {}) {
  let scene = null;
  const P01 = (api) => {
    if (!scene) throw new Error(`Modèle ${url} non chargé (preload)`);
    const copie = scene.clone(true);
    copie.updateMatrixWorld(true);
    // Racine exportée (ex. SM_Compresseur_R55) : mise à l'échelle po → m ; ses enfants sont les pièces.
    const racine = copie.children.length === 1 && copie.children[0].children.length > 1 ? copie.children[0] : copie;
    const parNom = new Map(racine.children.map((c) => [c.name, c]));
    for (const [ref, nom, ecl] of pieces) {
      const n = parNom.get(nom);
      if (!n) throw new Error(`${url} : pièce « ${nom} » absente du GLB`);
      n.matrix.copy(n.matrixWorld);
      n.matrix.decompose(n.position, n.quaternion, n.scale);
      n.removeFromParent();
      habille?.(n, nom);
      n.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      api.part(ref, n, ecl.map((v) => v * IN));
    }
    return { view };
  };
  return { preload: async () => { scene ??= await chargeGlb(url); }, P01 };
}
