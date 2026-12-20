// Buse au bout du boyau jaune enroulé à la paroi (décor de la visite, place-travail.glb), refaite à la préparation du
// décor, sans nouvel export (François, 2026-12-20 : capture de la lance pendue au boyau, « remplace la buse par la
// nouvelle »).
//
// L'export de la scène de la visite date d'avant sa version 254 : au bout libre du boyau pendait encore l'ancienne
// lance faite dans la visite (raccord gris à griffes, collet serti et ses trois sertissages, écrou, filets, corps,
// bague, cône et bec de laiton, orifice noir), fusionnée par matière avec d'autres pièces du décor. Ses triangles sont
// retirés, par zone (un cylindre autour de son axe, qui ne touche que la lance), et la buse à eau réglable en laiton du
// catalogue (bout-boyau-eau, celle que la visite pose depuis sa version 254) prend sa place, dans le même sens (bec
// vers le bas), son embout cannelé enfoncé dans le bout du boyau : le bout du boyau reste où il est (la buse, 13 cm
// devant le boyau, est plus courte que l'ancienne lance, 25 cm, son bec est donc plus haut).
//
// Allégée pour le téléphone : facettes des tours et dents des moletages réduites, une maille par matière, matières
// simples accordées au laiton du décor (sans carte d'environnement forte, le laiton plein métal paraîtrait noir).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as shapes from '../viewer/shapes.js';
import { buse, EMBOUT } from '../models/bout-boyau-eau/index.js';

// Repère de la visite (celui du groupe du décor). Ancienne lance (visite, avant la version 254 : boyau(sortie),
// K.BOYAU x 10,40, y 1,04, z 2,37 ; lance posée à B.y − 0,345) : axe vertical en x 10,525, z 2,165 ; du bec (y 0,444)
// au haut du collet (y 0,795) ; griffes du raccord jusqu'à 40 mm de l'axe. Le boyau voisin le plus proche passe à plus
// de 41 mm de l'axe (sommets) ; le bout libre du boyau (tube ouvert, rayon 17,5 mm) s'arrête à y 0,740.
const LANCE = { x: 10.525, z: 2.165, y0: 0.435, y1: 0.80, r: 0.0405 };
// Bout du boyau, relevé sur l'anneau de sommets du bout (place-travail.glb) : centre, et axe du boyau vers le bas
// (le bout descend en s'écartant un peu vers +x : pente de 0,0515, comme le tracé de la visite).
const BOUT = new THREE.Vector3(10.525, 0.740, 2.165);
const PENTE = 0.0515;
const JEU = 0.0005; // m : le six-pans touche presque le bout du boyau

// Matières simples, accordées au laiton exporté du décor (a9883f, métal 0,45, rugosité 0,5).
const MATIERES = {
  'buse-eau-laiton': { color: 0xa8843f, metalness: 0.45, roughness: 0.5 },
  'buse-eau-laiton-bruni': { color: 0x5e4c2e, metalness: 0.4, roughness: 0.65 },
  'buse-eau-acier': { color: 0x7b7f83, metalness: 0.45, roughness: 0.55 },
  'buse-eau-caoutchouc': { color: 0x1c1c1d, metalness: 0, roughness: 0.8 },
};

/** Retire d'un maillage indexé (sommets passés dans le repère donné) les triangles dont les trois sommets passent le
 *  test. Rend le nombre de triangles retirés. */
function retirer(o, versRepere, test) {
  const g = o.geometry, I = g.index, P = g.attributes.position;
  if (!I || !P) return 0;
  const M = new THREE.Matrix4().multiplyMatrices(versRepere, o.matrixWorld);
  const v = new THREE.Vector3(), ok = new Uint8Array(P.count);
  let un = false;
  for (let i = 0; i < P.count; i++) if ((ok[i] = test(v.fromBufferAttribute(P, i).applyMatrix4(M)) ? 1 : 0)) un = true;
  if (!un) return 0;
  const garde = [];
  for (let k = 0; k < I.count; k += 3) {
    const a = I.getX(k), b = I.getX(k + 1), c = I.getX(k + 2);
    if (!(ok[a] && ok[b] && ok[c])) garde.push(a, b, c);
  }
  const n = (I.count - garde.length) / 3;
  if (n) { g.setIndex(garde); g.computeBoundingSphere(); g.computeBoundingBox(); }
  return n;
}

/** Buse du catalogue, allégée (seg facettes aux tours, dents au plus aux moletages), fondue en une maille par matière.
 *  Repère du modèle : axe +y vers le boyau, 0 au bout du pare-chocs. */
function buseLegere(seg, dents) {
  const S = {
    ...shapes,
    lathe: (p, m, o = {}) => shapes.lathe(p, m, { ...o, seg: Math.min(o.seg ?? 32, seg) }),
    gear: (r0, r1, n, h, m, o) => shapes.gear(r0, r1, Math.min(n, dents), h, m, o),
  };
  const { groupe } = buse(S);
  groupe.updateMatrixWorld(true);
  const parMat = new Map();
  groupe.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(o.matrixWorld);
    const nom = o.material.name;
    if (!parMat.has(nom)) parMat.set(nom, []);
    parMat.get(nom).push(g);
  });
  const g = new THREE.Group(); g.name = 'Buse_boyau';
  let tri = 0;
  for (const [nom, geos] of parMat) {
    const geo = mergeGeometries(geos);
    geos.forEach((x) => x.dispose());
    tri += geo.attributes.position.count / 3;
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ name: nom, ...(MATIERES[nom] || MATIERES['buse-eau-laiton']) }));
    m.name = nom; g.add(m);
  }
  groupe.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  return { groupe: g, tri };
}

/**
 * Remplace l'ancienne lance du boyau enroulé par la buse du catalogue. groupe : groupe du décor (repère de la visite
 * tourné) ; pdt : la scène de place-travail.glb (dans groupe). Rend un bilan (triangles retirés et ajoutés), ou null
 * si la lance n'a pas été trouvée (décor changé : rien n'est posé).
 */
export function retoucherBuse(groupe, pdt, qualite = {}) {
  groupe.updateMatrixWorld(true);
  const versVisite = groupe.matrixWorld.clone().invert();
  const dansLance = (v) => v.y > LANCE.y0 && v.y < LANCE.y1 && Math.hypot(v.x - LANCE.x, v.z - LANCE.z) < LANCE.r;
  let retires = 0, ombre = false;
  pdt.traverse((o) => {
    // le boyau (seule maille texturée du coin) n'est pas touché : son bout ouvert reçoit l'embout de la buse
    if (!o.isMesh || o.material?.map) return;
    const n = retirer(o, versVisite, dansLance);
    if (n) { retires += n; ombre = ombre || o.castShadow; }
  });
  if (!retires) return null;

  const basse = qualite.niveau === 'basse';
  const { groupe: b, tri } = buseLegere(basse ? 12 : 20, basse ? 16 : 28);
  // pied de l'embout (EMBOUT.y0 du modèle) au bout du boyau, axe du modèle (+y) remontant le boyau
  const axe = new THREE.Vector3(-PENTE, 1, 0).normalize();
  b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axe);
  b.position.copy(BOUT).addScaledVector(axe, -(EMBOUT.y0 / 1000 + JEU));
  b.traverse((o) => { if (o.isMesh) { o.castShadow = ombre; o.receiveShadow = true; } });
  groupe.add(b);
  b.updateMatrixWorld(true);
  return { retires, ajoutes: tri };
}
