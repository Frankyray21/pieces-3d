// Géométrie FIDÈLE du Pack and Go AssemblageGeneral.SLDASM (modèle ForceTech de la Cubex 5200,
// projet P015125), lue sans SolidWorks dans les listes d'affichage de l'assemblage (scripts :
// /mnt/project-files/pack-and-go-cubex/scripts/, export cao_export3.py). Géométrie CAO
// complète (pas d'allègement, seuls les triangles en double sont retirés) ; chaque pièce
// source est stockée une fois et posée à chacune de ses positions (InstancedMesh pour les
// pièces répétées : maillons des chaînes, boulons…). Seul le compresseur, qui est un scan 3D
// de 5,4 M triangles, est allégé (60 %).
// Fichiers : public/equipment/cubex-5200-cao/cao/<groupe>.bin
//   u32 longueur de l'en-tête JSON { maillages: [{ min, max, nv, nf, i16 }],
//   lignes: [{ cle, mat, pieces, n, inst: [[maillage, m00 m01 m02 tx  m10 … tz]] }] } (bourré
//   à 4 octets) ; puis par maillage : positions Uint16 quantifiées dans sa boîte, indices
//   Uint16 (i16) ou Uint32, chacun bourré à 4 octets.
// Repère de la 5200 : X vers l'avant (mât), Y vers le haut, Z sur le côté (mètres).
import * as THREE from 'three';
import { crease } from '../cubex-mri-5200/track.js';

/** Sous-assemblages de premier niveau de AssemblageGeneral, dans l'ordre des pages P02 à P09. */
export const GROUPES = ['toit', 'plaque', 'support', 'mat', 'chenille', 'reservoir', 'panier', 'panierC'];
const cache = new Map();
let tour = 0; // machine quittée pendant un chargement : ce qui arrive ensuite n'est pas gardé

function decode(buf) {
  const dv = new DataView(buf);
  const hl = dv.getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  let off = 4 + hl;
  const pad = (n) => n + ((4 - (n % 4)) % 4);
  const geos = head.maillages.map((m) => {
    const q = new Uint16Array(buf, off, m.nv * 3);
    off += pad(m.nv * 6);
    const idx = m.i16 ? new Uint16Array(buf.slice(off, off + m.nf * 6)) : new Uint32Array(buf.slice(off, off + m.nf * 12));
    off += pad(m.nf * (m.i16 ? 6 : 12));
    const pos = new Float32Array(m.nv * 3);
    for (let i = 0; i < m.nv * 3; i++) {
      const k = i % 3;
      pos[i] = m.min[k] + (q[i] / 65535) * (m.max[k] - m.min[k]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    // 38° : au-dessus du pas de 30° des cylindres du modèle CAO (sinon une facette sur deux reste vive), sous les
    // chanfreins à 45°.
    return crease(g, 38);
  });
  return { geos, lignes: head.lignes };
}

/** Charge les groupes (navigateur : fetch ; Node : lecture du disque). */
export async function prechargerCao() {
  if (cache.size === GROUPES.length) return;
  const ici = tour;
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
    if (ici === tour) cache.set(n, decode(buf));
  }));
}

/** Rend la géométrie gardée (130 Mo) quand on quitte la machine ; elle est relue à la prochaine ouverture. */
export function libererCao() {
  tour++;
  cache.clear();
}

/** Variante à faces retournées d'une géométrie (instances en miroir). */
const miroirs = new WeakMap();
function miroir(g) {
  let m = miroirs.get(g);
  if (!m) {
    m = g.clone();
    const p = m.attributes.position.array, n = m.attributes.normal?.array;
    // géométrie non indexée (crease) : on échange les sommets 2 et 3 de chaque triangle
    for (const a of [p, n]) {
      if (!a) continue;
      for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; }
    }
    miroirs.set(g, m);
  }
  return m;
}

/**
 * Objet 3D d'une ligne : un maillage par pièce source, en InstancedMesh quand la pièce est
 * répétée. Les géométries sont partagées entre les lignes et les pages.
 * material : matière de la ligne, ou fonction (rang du maillage dans la ligne) → matière.
 * coupe (facultatif) : [y, matière du haut, matière du bas] : pièce d'un seul maillage faite de deux matières (filtre : tête
 * et cuve), partagée à la hauteur y de la machine ; mêmes triangles.
 */
export function objetLigne(l, geos, material, coupe = null) {
  const matiere = typeof material === 'function' ? material : () => material;
  let rang = 0;
  const g = new THREE.Group();
  g.name = l.cle;
  const parMaillage = new Map();
  for (const it of l.inst) {
    const e = it.slice(1);
    const m = new THREE.Matrix4().set(e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7], e[8], e[9], e[10], e[11], 0, 0, 0, 1);
    const cle = `${it[0]}${m.determinant() < 0 ? 'm' : ''}`;
    if (!parMaillage.has(cle)) parMaillage.set(cle, []);
    parMaillage.get(cle).push(m);
  }
  const suite = [];
  for (const [cle, ms] of parMaillage) {
    let geo = geos[parseInt(cle, 10)];
    if (cle.endsWith('m')) geo = miroir(geo);
    const m0 = matiere(rang++);
    if (coupe) partager(geo, ms[0], coupe[0]).forEach((x, i) => x && suite.push([x, ms, coupe[1 + i]]));
    else suite.push([geo, ms, m0]);
  }
  for (const [geo, ms, m0] of suite) {
    if (ms.length === 1) {
      const o = new THREE.Mesh(geo, m0);
      ms[0].decompose(o.position, o.quaternion, o.scale);
      // matrice exacte (les miroirs ne se décomposent pas toujours proprement)
      o.matrixAutoUpdate = false;
      o.matrix.copy(ms[0]);
      g.add(o);
    } else {
      const o = new THREE.InstancedMesh(geo, m0, ms.length);
      ms.forEach((m, i) => o.setMatrixAt(i, m));
      // Hauteur d'usure commune aux instances : maillons de chenille (leur boue est posée par peau.js), sinon hauteur moyenne.
      const chaine = /LailleEtMaille/.test(l.cle);
      // Chaîne : maillons de tons un peu différents, boue par plaques (l'acier reparaît), au lieu d'exemplaires identiques.
      if (chaine) ms.forEach((_, i) => { const k = 0.72 + 0.5 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); o.setColorAt(i, new THREE.Color(k * 1.05, k, k * 0.93)); });
      o.userData.hautUsure = chaine ? 0.62 : ms.reduce((s, m) => s + m.elements[13], 0) / ms.length + 0.01;
      o.instanceMatrix.needsUpdate = true;
      o.computeBoundingBox();
      o.computeBoundingSphere();
      g.add(o);
    }
  }
  return g;
}

/** Triangles au-dessus et au-dessous de la hauteur y (machine) d'une géométrie posée par M. */
const partages = new WeakMap();
function partager(geo, M, y) {
  if (partages.has(geo)) return partages.get(geo);
  const p = geo.attributes.position.array, n = geo.attributes.normal?.array, e = M.elements, l = [[[], []], [[], []]];
  for (let i = 0; i < p.length; i += 9) {
    const h = (k) => e[1] * p[i + k] + e[5] * p[i + k + 1] + e[9] * p[i + k + 2] + e[13], c = l[(h(0) + h(3) + h(6)) / 3 > y ? 0 : 1];
    for (let k = 0; k < 9; k++) { c[0].push(p[i + k]); if (n) c[1].push(n[i + k]); }
  }
  const r = l.map(([a, b]) => { if (!a.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(b, 3)); return g; });
  partages.set(geo, r);
  return r;
}

/** Données d'un groupe ({ geos, lignes }), après prechargerCao(). */
export function groupeCao(n) {
  const l = cache.get(n);
  if (!l) throw new Error(`Cubex 5200 CAO : groupe « ${n} » non chargé`);
  return l;
}
