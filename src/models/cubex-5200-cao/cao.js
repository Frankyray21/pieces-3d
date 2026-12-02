// Géométrie du Pack and Go AssemblageGeneral.SLDASM (modèle ForceTech de la Cubex 5200,
// projet P015125), lue sans SolidWorks dans les listes d'affichage de l'assemblage
// (scripts : /mnt/project-files/pack-and-go-cubex/scripts/, export cao_export.py) et allégée.
// Fichiers : public/equipment/cubex-5200-cao/cao/<groupe>.bin
//   u32 longueur de l'en-tête JSON { min, max, lignes: [{ cle, mat, pieces, n, nv, nf }] }
//   (bourré à 4 octets), positions Uint16 quantifiées dans la boîte du groupe (bourrées
//   à 4 octets), puis indices Uint32, locaux à chaque ligne, lignes à la suite.
// Repère de la 5200 : X vers l'avant (mât), Y vers le haut, Z sur le côté.
import * as THREE from 'three';
import { crease } from '../cubex-mri-5200/track.js';

/** Sous-assemblages de premier niveau de AssemblageGeneral, dans l'ordre des pages P02 à P09. */
export const GROUPES = ['toit', 'plaque', 'support', 'mat', 'chenille', 'reservoir', 'panier', 'panierC'];
const cache = new Map();

function decode(buf) {
  const dv = new DataView(buf);
  const hl = dv.getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  const nvTot = head.lignes.reduce((s, l) => s + l.nv, 0);
  const q = new Uint16Array(buf, 4 + hl, nvTot * 3);
  let fOff = 4 + hl + nvTot * 6 + ((nvTot * 3) % 2 ? 2 : 0);
  const { min: mn, max: mx } = head;
  let v0 = 0;
  const lignes = head.lignes.map((l) => {
    const pos = new Float32Array(l.nv * 3);
    for (let i = 0; i < l.nv * 3; i++) {
      const k = i % 3;
      pos[i] = mn[k] + (q[v0 * 3 + i] / 65535) * (mx[k] - mn[k]);
    }
    const idx = new Uint32Array(buf.slice(fOff, fOff + l.nf * 12));
    fOff += l.nf * 12;
    v0 += l.nv;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return { ...l, geo: crease(g, 32) };
  });
  return lignes;
}

/** Charge les groupes (navigateur : fetch ; Node : lecture du disque). */
export async function prechargerCao() {
  if (cache.size === GROUPES.length) return;
  await Promise.all(GROUPES.map(async (n) => {
    if (cache.has(n)) return;
    let buf;
    if (typeof window === 'undefined') {
      const { readFileSync } = await import('node:fs');
      const b = readFileSync(new URL(`../../../public/equipment/cubex-5200-cao/cao/${n}.bin`, import.meta.url));
      buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    } else {
      buf = await (await fetch(`equipment/cubex-5200-cao/cao/${n}.bin`)).arrayBuffer();
    }
    cache.set(n, decode(buf));
  }));
}

/** Lignes d'un groupe ({ cle, mat, pieces, geo }), après prechargerCao(). */
export function lignesCao(n) {
  const l = cache.get(n);
  if (!l) throw new Error(`Cubex 5200 CAO : groupe « ${n} » non chargé`);
  return l;
}
