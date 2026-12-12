// Regroupement des maillages pour l'affichage : un modèle du catalogue garde une pièce du manuel par objet (des
// centaines, voire des milliers de maillages). Ici, les maillages qui bougent ensemble et portent le même matériau
// sont fondus en un seul : quelques dizaines d'appels de dessin, ce qui garde la simulation fluide sur téléphone.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
/** Hauteur (m) sous laquelle un triangle n'a pas d'aire : deux sommets confondus, ou trois sommets alignés. */
const HAUTEUR_MIN = 1e-7;

/**
 * Copie de la géométrie en attributs Float32 ordinaires : les GLB compressés (meshopt) portent des attributs quantifiés
 * (entiers normalisés) ou entrelacés, qu'on ne peut ni transformer ni fondre tels quels.
 */
function enFlottants(g) {
  const c = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) {
    if (!a.isInterleavedBufferAttribute && a.array instanceof Float32Array && !a.normalized) { c.setAttribute(k, a.clone()); continue; }
    const n = a.count, s = a.itemSize, out = new Float32Array(n * s);
    const get = [a.getX, a.getY, a.getZ, a.getW];
    for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) out[i * s + j] = get[j].call(a, i);
    c.setAttribute(k, new THREE.BufferAttribute(out, s));
  }
  if (g.index) c.setIndex(g.index.clone());
  return c;
}

/**
 * Retire les triangles aplatis (deux sommets confondus, ou trois sommets alignés) d'une géométrie en flottants, sur
 * place. Ils ne dessinent rien, mais leurs normales sont nulles (computeVertexNormals ne peut pas les orienter) et une
 * carte graphique en remplit parfois un point quand même : les positions sont arrondies à l'écran, trois sommets
 * alignés ne le restent pas toujours. Ce point a alors une couleur non numérique (normale nulle normalisée), que le
 * flou du halo (post-traitement de scene.js) étale en un grand carré noir le temps d'une image. Les modèles du
 * catalogue en comptent beaucoup (Cubex MRI 5200 : 72 754 sur 902 358, dont 334 à trois sommets alignés).
 * Un sommet à normale nulle qui reste sur un vrai triangle reçoit la normale de la face.
 * Rend le nombre de triangles retirés.
 */
export function sansAplatis(g) {
  const pos = g.attributes.position;
  if (!pos) return 0;
  const nor = g.attributes.normal, idx = g.index;
  const nt = Math.floor((idx ? idx.count : pos.count) / 3);
  const garde = new Uint8Array(nt);
  let retires = 0;
  for (let t = 0; t < nt; t++) {
    const a = idx ? idx.getX(3 * t) : 3 * t, b = idx ? idx.getX(3 * t + 1) : 3 * t + 1, c = idx ? idx.getX(3 * t + 2) : 3 * t + 2;
    _a.fromBufferAttribute(pos, a); _b.fromBufferAttribute(pos, b); _c.fromBufferAttribute(pos, c);
    const cote2 = Math.max(_a.distanceToSquared(_b), _b.distanceToSquared(_c), _c.distanceToSquared(_a));
    _n.subVectors(_b, _a).cross(_c.sub(_a)); // longueur : deux fois l'aire, soit hauteur × plus grand côté
    if (!(_n.lengthSq() > HAUTEUR_MIN * HAUTEUR_MIN * cote2)) { retires++; continue; } // (faux aussi si non numérique)
    garde[t] = 1;
    if (!nor) continue;
    for (const i of [a, b, c]) {
      const x = nor.getX(i), y = nor.getY(i), z = nor.getZ(i);
      if (!(x * x + y * y + z * z > 1e-12)) { _n.normalize(); nor.setXYZ(i, _n.x, _n.y, _n.z); }
    }
  }
  if (!retires) return 0;
  if (idx) {
    const out = new idx.array.constructor((nt - retires) * 3);
    for (let t = 0, k = 0; t < nt; t++) if (garde[t]) { out[k++] = idx.getX(3 * t); out[k++] = idx.getX(3 * t + 1); out[k++] = idx.getX(3 * t + 2); }
    g.setIndex(new THREE.BufferAttribute(out, 1));
  } else {
    for (const [nom, a] of Object.entries(g.attributes)) {
      const s = a.itemSize * 3, out = new a.array.constructor((nt - retires) * s);
      for (let t = 0, k = 0; t < nt; t++) if (garde[t]) { out.set(a.array.subarray(t * s, (t + 1) * s), k); k += s; }
      g.setAttribute(nom, new THREE.BufferAttribute(out, a.itemSize, a.normalized));
    }
  }
  return retires;
}

/** Signature des attributs : seules des géométries semblables se fondent ensemble. */
function signature(g) {
  return `${Object.keys(g.attributes).sort().map((k) => `${k}${g.attributes[k].itemSize}`).join(',')}|${g.index ? 'I' : 'N'}`;
}

/**
 * Fond une liste de maillages dans le repère de `repere` (objet de la scène) : un maillage par matériau.
 * Rend les nouveaux maillages (non attachés). ombre : les maillages fondus portent des ombres.
 */
export function fondre(maillages, repere, { ombre = true } = {}) {
  repere.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(repere.matrixWorld).invert();
  const lots = new Map();
  for (const o of maillages) {
    if (Array.isArray(o.material)) continue; // rare : laissé tel quel par l'appelant
    const g = o.geometry;
    const cle = `${o.material.uuid}|${signature(g)}`;
    _m.multiplyMatrices(inv, o.matrixWorld);
    const c = enFlottants(g).applyMatrix4(_m);
    if (_m.determinant() < 0 && c.index) {
      // pièce en miroir : ordre des sommets retourné pour garder les faces vers l'extérieur
      const ix = c.index.array;
      for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    }
    sansAplatis(c);
    if (!(c.index ? c.index.count : c.attributes.position?.count)) { c.dispose(); continue; } // plus rien à dessiner
    if (!lots.has(cle)) lots.set(cle, { material: o.material, geos: [] });
    lots.get(cle).geos.push(c);
  }
  const out = [];
  for (const { material, geos } of lots.values()) {
    const g = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (!g) continue;
    for (const x of geos) if (x !== g) x.dispose();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.castShadow = ombre;
    m.receiveShadow = true;
    m.userData.fusion = true;
    out.push(m);
  }
  return out;
}

/**
 * Fond un modèle autour de ses objets mobiles : chaque objet mobile garde ses propres maillages fondus (dans son
 * repère, il continue de bouger), le reste est fondu dans le repère de la racine. Les objets mobiles peuvent être
 * imbriqués (la broche dans la tête) : chacun s'arrête aux objets mobiles qu'il contient.
 * garder(o) : maillage laissé tel quel (déformé ou caché par l'animation).
 */
export function fondreAutour(racine, mobiles, { garder = () => false } = {}) {
  const ens = new Set(mobiles);
  racine.updateMatrixWorld(true);
  const collecter = (depart) => {
    const liste = [];
    const visiter = (o) => {
      if (o !== depart && ens.has(o)) return;
      if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.visible && !garder(o) && !Array.isArray(o.material)) liste.push(o);
      for (const c of o.children) visiter(c);
    };
    visiter(depart);
    return liste;
  };
  const traiter = (depart) => {
    const liste = collecter(depart);
    if (!liste.length) return;
    const fondus = fondre(liste, depart);
    for (const o of liste) { o.visible = false; o.geometry = new THREE.BufferGeometry(); }
    for (const f of fondus) depart.add(f);
  };
  traiter(racine);
  for (const m of mobiles) traiter(m);
}

/** Petits objets cachés : pièces dont la boîte est plus petite que `taille` (m), invisibles à cette distance. */
export function cacherPetits(racine, taille) {
  const b = new THREE.Box3(), s = new THREE.Vector3();
  racine.updateMatrixWorld(true);
  racine.traverse((o) => {
    if (!o.isMesh) return;
    b.setFromObject(o).getSize(s);
    if (s.length() < taille) o.visible = false;
  });
}
