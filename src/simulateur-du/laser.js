// Laser d'alignement de la glissière (manuel de l'utilisateur, p. 98 : « 2. Laser d'alignement » ; p. 137 : « le laser
// est activé à l'aide du bouton Laser », bouton présent en modes Déplacement et Mise en place, p. 139-140).
//
// Le manuel de l'utilisateur ne décrit pas le faisceau : sa source et sa direction viennent du manuel de pièces. Le
// support du laser (P182 du DU311, repris du P180 du TVK) porte deux modules laser (P184, repris du P182 du TVK), un sur
// la face extérieure de chaque colonne du cadre dressé ; chaque faisceau sort selon +X de son module, vers l'extérieur
// de la machine, donc vers la paroi de la galerie de son côté. Le cadre bascule autour d'un axe parallèle aux faisceaux :
// ils restent horizontaux, plus bas mât couché, plus haut mât dressé ; le balancement ne les déplace pas.
//
// Dessin : un trait rouge de la fenêtre de sortie du module jusqu'au roc, et un point rouge sur le roc. Le faisceau
// s'arrête sur le roc de la galerie (pas sur les travailleurs ni sur les autres objets : simplification).
// Hypothèses de dessin : le manuel de l'utilisateur et le manuel de pièces ne disent rien du faisceau lui-même. Sont
// donc estimés : la couleur rouge (ROUGE), les diamètres du trait (4 mm), du point (16 mm) et du halo (56 mm), le
// faisceau visible dans l'air (poussière de la galerie) et le motif en point. Le motif est le plus douteux : le disque
// du support P182 se règle en rotation autour de l'axe du faisceau par trois boutonnières en arc, réglage qui n'a de
// sens que pour un motif non circulaire (ligne ou croix) ; les manuels ne tranchent pas, le point est gardé.
// Allumé quand la console est allumée et le laser activé ; l'arrêt d'urgence laisse les feux et les indicateurs allumés
// (p. 132) : il ne l'éteint pas.
//
// Lancer de rayon : le roc compte environ 200 000 triangles ; un lancer de rayon de three.js les parcourt tous (une
// quinzaine de millisecondes par faisceau). Les triangles sont donc rangés une fois par tranches le long de la galerie,
// avec leur boîte : un faisceau ne teste que les triangles proches de lui (quelques centièmes de milliseconde). Le
// point n'est recalculé que si un module a bougé ou si le laser a changé d'état.
import * as THREE from 'three';

const SORTIE = 0.0066; // m : fenêtre de sortie du faisceau devant la face d'appui du module (P182 du TVK, 0,26 po)
const PORTEE = 6;      // m : longueur dessinée sans roc touché (la galerie fait environ 5,5 m de large)
const TRANCHE = 0.5;   // m : largeur des tranches du roc le long de la galerie (x)
const ROUGE = 0xff2a1a; // couleur estimée (hypothèse de dessin, voir plus haut)

/** Triangles du roc rangés par tranches selon x (repère du maillage), avec leur boîte englobante. */
function rangerRoc(mesh) {
  const g = mesh.geometry, P = g.attributes.position, I = g.index;
  const n = I ? I.count / 3 : P.count / 3;
  const som = (t, k) => (I ? I.getX(t * 3 + k) : t * 3 + k);
  const bb = new Float32Array(n * 6);
  let x0 = Infinity, x1 = -Infinity;
  for (let t = 0; t < n; t++) {
    let ax = Infinity, bx = -Infinity, ay = Infinity, by = -Infinity, az = Infinity, bz = -Infinity;
    for (let k = 0; k < 3; k++) {
      const i = som(t, k), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (x < ax) ax = x; if (x > bx) bx = x;
      if (y < ay) ay = y; if (y > by) by = y;
      if (z < az) az = z; if (z > bz) bz = z;
    }
    const o = t * 6;
    bb[o] = ax; bb[o + 1] = bx; bb[o + 2] = ay; bb[o + 3] = by; bb[o + 4] = az; bb[o + 5] = bz;
    if (ax < x0) x0 = ax; if (bx > x1) x1 = bx;
  }
  const nb = Math.max(1, Math.ceil((x1 - x0) / TRANCHE));
  const tr = (x) => Math.min(nb - 1, Math.max(0, Math.floor((x - x0) / TRANCHE)));
  // deux passes : compte par tranche, puis liste des triangles de chaque tranche (un triangle à cheval va dans les deux)
  const debut = new Uint32Array(nb + 1);
  for (let t = 0; t < n; t++) for (let j = tr(bb[t * 6]); j <= tr(bb[t * 6 + 1]); j++) debut[j + 1]++;
  for (let j = 0; j < nb; j++) debut[j + 1] += debut[j];
  const liste = new Uint32Array(debut[nb]), rempli = debut.slice(0, nb);
  for (let t = 0; t < n; t++) for (let j = tr(bb[t * 6]); j <= tr(bb[t * 6 + 1]); j++) liste[rempli[j]++] = t;
  return { P, som, bb, debut, liste, tr };
}

/**
 * Faisceaux du laser d'alignement. scene : scène three.js ; machine : racine du modèle de la foreuse (on y cherche les
 * modules P184) ; roc : maillage du roc de la galerie. Retourne { maj(on), modules } : maj est à appeler à chaque
 * image, avant le rendu (le faisceau suit la machine).
 */
export function creerLaser({ scene, machine, roc }) {
  const modules = [];
  machine.traverse((o) => { if (o.userData.assemblyId === 'P184') modules.push(o); });
  if (modules.length !== 2) console.warn(`Laser d'alignement : ${modules.length} module(s) P184 trouvé(s) au lieu de 2`);

  // trait (cylindre de 1 m selon +Y, base à l'origine, étiré à la distance du roc) et point sur le roc, avec un halo ;
  // diamètres estimés (trait 4 mm, point 16 mm, halo 56 mm) : hypothèses de dessin
  const geoTrait = new THREE.CylinderGeometry(0.002, 0.002, 1, 6, 1, true).translate(0, 0.5, 0);
  const geoPoint = new THREE.CircleGeometry(0.008, 16), geoHalo = new THREE.CircleGeometry(0.028, 20);
  const lumiere = (opacity) => new THREE.MeshBasicMaterial({ color: ROUGE, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const matTrait = lumiere(0.55), matHalo = lumiere(0.35);
  const matPoint = new THREE.MeshBasicMaterial({ color: ROUGE, toneMapped: false });
  const rien = () => {}; // ni ombre ni clic : ces maillages ne se touchent pas (lancers de rayon de la scène)
  const faisceaux = modules.map(() => {
    const trait = new THREE.Mesh(geoTrait, matTrait), point = new THREE.Mesh(geoPoint, matPoint), halo = new THREE.Mesh(geoHalo, matHalo);
    point.add(halo);
    halo.position.z = 0.0005;
    for (const m of [trait, point, halo]) { m.raycast = rien; m.visible = false; m.renderOrder = 2; }
    halo.visible = true; // suit le point
    scene.add(trait, point);
    return { trait, point };
  });

  let index = null;               // triangles du roc par tranches, calculés au premier allumage
  let signature = '';             // état et poses des modules au dernier calcul
  const inv = new THREE.Matrix4(), nrm = new THREE.Matrix3();
  const ray = new THREE.Ray(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
  const o = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

  /** Roc touché par le faisceau (origine o, direction d, monde) : { dist, point, normale } ou null. */
  function lancer(o, d, sortie) {
    roc.updateWorldMatrix(true, false);
    inv.copy(roc.matrixWorld).invert();
    ray.origin.copy(o).applyMatrix4(inv);
    ray.direction.copy(d).transformDirection(inv);
    const fin = q.copy(ray.direction).multiplyScalar(PORTEE).add(ray.origin);
    const x0 = Math.min(ray.origin.x, fin.x), x1 = Math.max(ray.origin.x, fin.x);
    const y0 = Math.min(ray.origin.y, fin.y), y1 = Math.max(ray.origin.y, fin.y);
    const z0 = Math.min(ray.origin.z, fin.z), z1 = Math.max(ray.origin.z, fin.z);
    const { P, som, bb, debut, liste, tr } = index;
    let best = Infinity, tBest = -1;
    for (let j = tr(x0); j <= tr(x1); j++) {
      for (let k = debut[j]; k < debut[j + 1]; k++) {
        const t = liste[k], e = t * 6;
        if (bb[e + 1] < x0 || bb[e] > x1 || bb[e + 3] < y0 || bb[e + 2] > y1 || bb[e + 5] < z0 || bb[e + 4] > z1) continue;
        a.fromBufferAttribute(P, som(t, 0)); b.fromBufferAttribute(P, som(t, 1)); c.fromBufferAttribute(P, som(t, 2));
        if (!ray.intersectTriangle(a, b, c, false, q)) continue;
        const dist = q.distanceTo(ray.origin);
        if (dist < best) { best = dist; tBest = t; sortie.point.copy(q); }
      }
    }
    if (tBest < 0 || best > PORTEE) return null;
    // normale du triangle touché, tournée vers le laser, puis point et normale dans le monde
    a.fromBufferAttribute(P, som(tBest, 0)); b.fromBufferAttribute(P, som(tBest, 1)); c.fromBufferAttribute(P, som(tBest, 2));
    sortie.normale.subVectors(c, b).cross(q.subVectors(a, b)).applyMatrix3(nrm.getNormalMatrix(roc.matrixWorld)).normalize();
    sortie.point.applyMatrix4(roc.matrixWorld);
    if (sortie.normale.dot(d) > 0) sortie.normale.negate();
    sortie.dist = sortie.point.distanceTo(o);
    return sortie;
  }

  const touche = { dist: 0, point: new THREE.Vector3(), normale: new THREE.Vector3() };
  /** À chaque image, avant le rendu. on : console allumée et laser activé. Retourne vrai si les faisceaux ont changé. */
  function maj(on) {
    if (!on) {
      if (signature) { for (const f of faisceaux) { f.trait.visible = false; f.point.visible = false; } signature = ''; return true; }
      return false;
    }
    if (!index) index = rangerRoc(roc);
    // pose des modules (la machine a pu bouger : translation, direction, basculement du mât ; le glissement du mât ne
    // les déplace pas : ils sont sur le corps du basculement, à z = ±0,900 m aux deux butées du glissement)
    let sig = '';
    for (const m of modules) {
      m.updateWorldMatrix(true, false);
      const e = m.matrixWorld.elements;
      sig += `${e[0].toFixed(4)},${e[1].toFixed(4)},${e[2].toFixed(4)},${e[12].toFixed(4)},${e[13].toFixed(4)},${e[14].toFixed(4)};`;
    }
    if (sig === signature) return false;
    signature = sig;
    modules.forEach((m, i) => {
      const { trait, point } = faisceaux[i];
      d.setFromMatrixColumn(m.matrixWorld, 0).normalize();
      o.setFromMatrixPosition(m.matrixWorld).addScaledVector(d, SORTIE);
      const h = lancer(o, d, touche);
      trait.position.copy(o);
      trait.quaternion.setFromUnitVectors(Y, d);
      trait.scale.set(1, h ? h.dist : PORTEE, 1);
      trait.visible = true;
      point.visible = !!h;
      if (h) {
        // point posé à plat sur le roc, 3 mm devant lui
        point.position.copy(h.point).addScaledVector(h.normale, 0.003);
        point.quaternion.setFromUnitVectors(Z, n.copy(h.normale));
      }
    });
    return true;
  }

  return { maj, modules, faisceaux };
}
