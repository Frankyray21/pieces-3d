// Géométrie de la Cubex 6200 tirée du modèle SolidWorks CUBEX6200 REF (converti en STL par
// le client, 575 101 triangles, en mètres). Découpée en groupes de pièces par tools (voir
// la fiche) et allégée ; positions quantifiées sur 16 bits dans la boîte de chaque groupe.
// Fichiers : public/equipment/cubex-mri-6200/stl/<groupe>.bin
//   en-tête : nv, nf (Uint32), min xyz, max xyz (Float32) ; puis positions Uint16 (nv × 3,
//   bourrées à 4 octets), puis indices Uint32 (nf × 3).
// Repère machine (comme la 5200) : X vers l'avant (mât), Y vers le haut, bas du châssis à y = 0.
import * as THREE from 'three';
import { crease } from '../cubex-mri-5200/track.js';

export const GROUPES = ['chassis', 'plaque', 'toit', 'reservoir', 'cadre_avant'];
const cache = new Map();

function decode(buf) {
  const dv = new DataView(buf);
  const nv = dv.getUint32(0, true), nf = dv.getUint32(4, true);
  const mn = [0, 1, 2].map((i) => dv.getFloat32(8 + i * 4, true));
  const mx = [0, 1, 2].map((i) => dv.getFloat32(20 + i * 4, true));
  const q = new Uint16Array(buf, 32, nv * 3);
  const off = 32 + nv * 6 + ((nv * 3) % 2 ? 2 : 0);
  const idx = new Uint32Array(buf.slice(off, off + nf * 12));
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) { const k = i % 3; pos[i] = mn[k] + (q[i] / 65535) * (mx[k] - mn[k]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return crease(g, 32);
}

/** Charge les groupes (navigateur : fetch ; Node : lecture du disque). */
export async function prechargerStl() {
  if (cache.size === GROUPES.length) return;
  await Promise.all(GROUPES.map(async (n) => {
    if (cache.has(n)) return;
    let buf;
    if (typeof window === 'undefined') {
      const { readFileSync } = await import('node:fs');
      const b = readFileSync(new URL(`../../../public/equipment/cubex-mri-6200/stl/${n}.bin`, import.meta.url));
      buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    } else {
      buf = await (await fetch(`equipment/cubex-mri-6200/stl/${n}.bin`)).arrayBuffer();
    }
    cache.set(n, decode(buf));
  }));
}

/** Géométrie d'un groupe (copie), après prechargerStl(). */
export function stlGeo(n) {
  const g = cache.get(n);
  if (!g) throw new Error(`Cubex 6200 : groupe STL « ${n} » non chargé`);
  return g.clone();
}
