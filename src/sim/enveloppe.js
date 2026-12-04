// Enveloppe des corps d'un rig (simulation) : pour chaque corps mobile, un petit nuage de points extrêmes (les
// sommets les plus avancés dans quelques centaines de directions), pris sur les maillages du modèle au repos.
// Transformés par la matrice du corps, ils donnent à chaque pas le point le plus haut, le plus bas et le plus
// écarté de la machine, quelle que soit sa pose : contact au sol, au toit et aux parois de la galerie.
//
// À construire après le Rig (au repos, avant tout mouvement) et avant la fusion des maillages pour l'affichage
// (fusion.js libère les sommets des pièces d'origine).
import * as THREE from 'three';

/** Directions réparties sur la sphère (spirale de Fibonacci), plus les six axes. */
function directions(n) {
  const out = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const phi = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * phi;
    out.push([r * Math.cos(a), y, r * Math.sin(a)]);
  }
  return out;
}
const DIRS_FIN = directions(420);
// 26 directions (axes, arêtes, coins) pour le premier tri, maillage par maillage
const DIRS_GROS = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) DIRS_GROS.push([x, y, z]);

/** Points extrêmes d'un nuage (x, y, z à plat) dans une liste de directions ; retourne les indices retenus. */
function extremes(pts, n, dirs) {
  const garde = new Set();
  for (const [dx, dy, dz] of dirs) {
    let best = -Infinity, ib = -1;
    for (let i = 0; i < n; i++) {
      const d = pts[3 * i] * dx + pts[3 * i + 1] * dy + pts[3 * i + 2] * dz;
      if (d > best) { best = d; ib = i; }
    }
    if (ib >= 0) garde.add(ib);
  }
  return garde;
}

/**
 * Enveloppe de chaque corps du rig : Map nom → Float32Array (x, y, z dans le repère de la racine, machine au
 * repos). Le rig doit être à ses valeurs de construction. Les vérins détaillés (entre deux corps), les flexibles
 * et les objets cachés sont laissés de côté ; ignore(o) écarte d'autres maillages ; extra ajoute des points.
 */
export function enveloppes(rig, root, { ignore = () => false, extra = {} } = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const parObjet = new Map(rig.objects.map((e) => [e.obj, e]));
  const exclus = new Set();
  for (const r of rig.rams) { exclus.add(r.obj); if (r.visual) exclus.add(r.visual); }
  for (const f of rig.flexes) exclus.add(f.mesh);
  const tas = new Map(); // corps → tableau de points candidats
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes?.position || ignore(o)) return;
    let corps = 'chassis';
    for (let a = o; a && a !== root; a = a.parent) {
      if (!a.visible || exclus.has(a)) return;
      if (corps === 'chassis' && parObjet.has(a)) { const b = parObjet.get(a).body; corps = Array.isArray(b) ? b[0] : b; }
    }
    const pos = o.geometry.attributes.position, n = pos.count;
    m.multiplyMatrices(inv, o.matrixWorld);
    const pts = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m); pts[3 * i] = v.x; pts[3 * i + 1] = v.y; pts[3 * i + 2] = v.z; }
    let liste = tas.get(corps);
    if (!liste) tas.set(corps, (liste = []));
    const garde = n <= 26 ? null : extremes(pts, n, DIRS_GROS);
    if (garde) for (const i of garde) liste.push(pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]);
    else for (let i = 0; i < 3 * n; i++) liste.push(pts[i]);
  });
  // points ajoutés à la main (pièces instanciées, que le parcours ne lit pas) : { corps: [x, y, z, ...] }
  for (const [corps, pts] of Object.entries(extra)) {
    if (!tas.has(corps)) tas.set(corps, []);
    tas.get(corps).push(...pts);
  }
  const out = new Map();
  for (const [corps, liste] of tas) {
    const pts = Float32Array.from(liste), n = pts.length / 3;
    const garde = [...extremes(pts, n, DIRS_FIN)];
    const fin = new Float32Array(3 * garde.length);
    garde.forEach((i, k) => { fin[3 * k] = pts[3 * i]; fin[3 * k + 1] = pts[3 * i + 1]; fin[3 * k + 2] = pts[3 * i + 2]; });
    out.set(corps, fin);
  }
  return out;
}

/**
 * Mesure une enveloppe pour les valeurs courantes du rig : boîte de la machine dans le repère du monde.
 * monde : matrice de la racine (pose de la machine) ; corps : noms des corps à mesurer (tous par défaut).
 * Retourne { bas, haut, zMin, zMax, xMin, xMax, sommet: [x, z] (point le plus haut), pied: [x, z] (le plus bas) }.
 * rig.computeJ() doit avoir été appelé.
 */
export function mesurer(env, rig, monde, corps = null, out = {}) {
  let bas = Infinity, haut = -Infinity, zMin = Infinity, zMax = -Infinity, xMin = Infinity, xMax = -Infinity;
  let sx = 0, sz = 0, px = 0, pz = 0;
  const M = _M;
  for (const nom of corps || env.keys()) {
    const pts = env.get(nom);
    if (!pts) continue;
    const e = M.multiplyMatrices(monde, rig.bodies.get(nom).J).elements;
    for (let i = 0; i < pts.length; i += 3) {
      const x0 = pts[i], y0 = pts[i + 1], z0 = pts[i + 2];
      const x = e[0] * x0 + e[4] * y0 + e[8] * z0 + e[12];
      const y = e[1] * x0 + e[5] * y0 + e[9] * z0 + e[13];
      const z = e[2] * x0 + e[6] * y0 + e[10] * z0 + e[14];
      if (y < bas) { bas = y; px = x; pz = z; }
      if (y > haut) { haut = y; sx = x; sz = z; }
      if (z < zMin) zMin = z;
      if (z > zMax) zMax = z;
      if (x < xMin) xMin = x;
      if (x > xMax) xMax = x;
    }
  }
  return Object.assign(out, { bas, haut, zMin, zMax, xMin, xMax, sommet: [sx, sz], pied: [px, pz] });
}

/**
 * Marge sous un plafond : plus petite distance verticale entre l'enveloppe et plafond(x, z), hauteur libre
 * au-dessus du point (x, z) du monde. Négative si un point traverse le plafond. Les points sous « seuil » (m)
 * ne sont pas comparés (le plafond n'y descend jamais). rig.computeJ() doit avoir été appelé.
 * Retourne { marge, x, y, z } (point le plus proche du plafond ; marge Infinity si aucun point n'atteint le seuil).
 */
export function margePlafond(env, rig, monde, corps, plafond, seuil = 0, out = {}) {
  let marge = Infinity, mx = 0, my = 0, mz = 0;
  const M = _M;
  for (const nom of corps || env.keys()) {
    const pts = env.get(nom);
    if (!pts) continue;
    const e = M.multiplyMatrices(monde, rig.bodies.get(nom).J).elements;
    for (let i = 0; i < pts.length; i += 3) {
      const x0 = pts[i], y0 = pts[i + 1], z0 = pts[i + 2];
      const y = e[1] * x0 + e[5] * y0 + e[9] * z0 + e[13];
      if (y < seuil) continue;
      const x = e[0] * x0 + e[4] * y0 + e[8] * z0 + e[12];
      const z = e[2] * x0 + e[6] * y0 + e[10] * z0 + e[14];
      const m = plafond(x, z) - y;
      if (m < marge) { marge = m; mx = x; my = y; mz = z; }
    }
  }
  return Object.assign(out, { marge, x: mx, y: my, z: mz });
}
const _M = new THREE.Matrix4();
