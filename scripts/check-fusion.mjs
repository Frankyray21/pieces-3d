// Contrôle du regroupement des maillages de la page Simulation (src/simulation/fusion.js), sans navigateur.
//
// Les modèles du catalogue comptent des triangles aplatis (deux sommets confondus, ou trois sommets alignés) dont les
// normales sont nulles. Dans la simulation, un tel triangle rempli par la carte graphique donne un point de couleur non
// numérique, que le halo étale en un grand carré noir le temps d'une image. fondre() les retire (sansAplatis).
// Ce contrôle vérifie, sur des géométries d'essai puis sur la Cubex MRI 5200 entière (vue F04) :
//   - qu'il ne reste ni triangle aplati, ni normale nulle ou non numérique dans les maillages fondus ;
//   - que rien de visible n'est perdu : même surface totale, même boîte englobante, mêmes matériaux.
//
// Usage : node scripts/check-fusion.mjs
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';
import builders from '../src/models/cubex-mri-5200/index.js';
import { fondre, sansAplatis } from '../src/simulation/fusion.js';

let failed = false;
const fail = (msg) => { console.log(`✕ ${msg}`); failed = true; };
const ok = (msg) => console.log(`✓ ${msg}`);

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), AC = new THREE.Vector3();
/** Triangles, triangles aplatis (hauteur < 0,1 µm), sommets à normale nulle ou non numérique, surface (m²).
 *  boite : agrandie par les sommets des vrais triangles (ceux qui dessinent quelque chose). */
function mesurer(g, matrice = null, boite = null) {
  const pos = g.attributes.position, nor = g.attributes.normal, idx = g.index;
  const nt = (idx ? idx.count : pos.count) / 3;
  const r = { triangles: nt, aplatis: 0, normalesNulles: 0, surface: 0 };
  for (let t = 0; t < nt; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => (idx ? idx.getX(3 * t + k) : 3 * t + k));
    A.fromBufferAttribute(pos, a); B.fromBufferAttribute(pos, b); C.fromBufferAttribute(pos, c);
    if (matrice) { A.applyMatrix4(matrice); B.applyMatrix4(matrice); C.applyMatrix4(matrice); }
    const cote2 = Math.max(A.distanceToSquared(B), B.distanceToSquared(C), C.distanceToSquared(A));
    const aire2 = N.subVectors(B, A).cross(AC.subVectors(C, A)).length();
    if (!(aire2 * aire2 > 1e-14 * cote2)) r.aplatis++;
    else if (boite) { boite.expandByPoint(A); boite.expandByPoint(B); boite.expandByPoint(C); }
    r.surface += aire2 / 2;
    if (nor) for (const i of [a, b, c]) if (!(Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i)) > 1e-6)) r.normalesNulles++;
  }
  return r;
}

// ---------------------------------------------------------------- 1. géométries d'essai

{
  // sans index : un vrai triangle, un triangle à deux sommets confondus, un triangle à trois sommets alignés
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    2, 0, 0, 2, 0, 0, 3, 1, 0,
    0, 0, 1, 0, 0.5, 1, 0, 2, 1,
  ], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0.2, 0.2, 0.2, 0.2, 0.3, 0.3, 0.5, 0.5, 0.6, 0.6, 0.7, 0.7], 2));
  g.computeVertexNormals();
  const avant = mesurer(g);
  const retires = sansAplatis(g);
  const apres = mesurer(g);
  if (avant.aplatis !== 2 || avant.normalesNulles !== 6) fail(`essai sans index : attendu 2 triangles aplatis à normales nulles au départ, trouvé ${avant.aplatis} et ${avant.normalesNulles} sommets`);
  if (retires !== 2 || apres.triangles !== 1 || apres.aplatis || apres.normalesNulles) fail(`essai sans index : ${retires} retirés, reste ${apres.triangles} triangles, ${apres.aplatis} aplatis, ${apres.normalesNulles} normales nulles`);
  if (g.attributes.uv.count !== 3 || g.attributes.uv.getX(1) !== 1 || g.attributes.normal.getZ(0) !== 1) fail('essai sans index : les attributs du triangle gardé ne suivent pas');
  if (Math.abs(apres.surface - avant.surface) > 1e-12) fail('essai sans index : surface changée');
}
{
  // avec index : deux vrais triangles, un triangle aplati ; un sommet d'un vrai triangle a une normale nulle
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0.5, 0.5, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1], 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 0, 4, 2]);
  const retires = sansAplatis(g);
  const apres = mesurer(g);
  if (retires !== 1 || g.index.count !== 6 || apres.aplatis) fail(`essai avec index : ${retires} retiré, ${g.index.count / 3} triangles restants`);
  if (apres.normalesNulles || g.attributes.normal.getZ(2) !== 1) fail('essai avec index : la normale nulle d\'un vrai triangle n\'a pas repris celle de la face');
  if (g.attributes.position.count !== 5) fail('essai avec index : les sommets ne doivent pas bouger');
}
{
  // rien à retirer : la géométrie reste telle quelle (mêmes tableaux)
  const g = new THREE.BoxGeometry(1, 2, 3).toNonIndexed();
  const tableau = g.attributes.position.array;
  if (sansAplatis(g) !== 0 || g.attributes.position.array !== tableau) fail('essai sans triangle aplati : la géométrie a été refaite');
}
if (!failed) ok('sansAplatis : triangles aplatis retirés avec ou sans index, attributs suivis, normale nulle réparée');

// ---------------------------------------------------------------- 2. Cubex MRI 5200 entière

{
  const modele = buildProcedural(builders, 'F04', { quality: 1 });
  const racine = modele.root;
  racine.updateMatrixWorld(true);
  const maillages = [];
  racine.traverse((o) => { if (o.isMesh && !Array.isArray(o.material)) maillages.push(o); });
  const avant = { triangles: 0, aplatis: 0, normalesNulles: 0, surface: 0 };
  const boiteAvant = new THREE.Box3();
  for (const o of maillages) {
    const m = mesurer(o.geometry, o.matrixWorld, boiteAvant);
    for (const k of Object.keys(avant)) avant[k] += m[k];
  }
  const materiauxAvant = new Set(maillages.map((o) => o.material.uuid));
  const fondus = fondre(maillages, racine);
  const apres = { triangles: 0, aplatis: 0, normalesNulles: 0, surface: 0 };
  const boiteApres = new THREE.Box3();
  for (const f of fondus) {
    f.applyMatrix4(racine.matrixWorld); f.updateMatrixWorld(true);
    const m = mesurer(f.geometry, f.matrixWorld, boiteApres);
    for (const k of Object.keys(apres)) apres[k] += m[k];
  }
  console.log(`Cubex MRI 5200 (F04) : ${maillages.length} maillages, ${avant.triangles} triangles dont ${avant.aplatis} aplatis (${avant.normalesNulles} sommets à normale nulle), ${avant.surface.toFixed(3)} m²`);
  console.log(`  fondue : ${fondus.length} maillages, ${apres.triangles} triangles, ${apres.aplatis} aplatis, ${apres.normalesNulles} normales nulles, ${apres.surface.toFixed(3)} m²`);
  if (avant.aplatis === 0) fail('le modèle n\'a plus de triangle aplati : ce contrôle ne vérifie plus rien (le retirer ou le revoir)');
  if (apres.aplatis) fail(`${apres.aplatis} triangles aplatis restent dans les maillages fondus`);
  if (apres.normalesNulles) fail(`${apres.normalesNulles} sommets à normale nulle restent dans les maillages fondus`);
  if (apres.triangles !== avant.triangles - avant.aplatis) fail(`triangles : ${apres.triangles} après, ${avant.triangles - avant.aplatis} attendus`);
  if (Math.abs(apres.surface - avant.surface) > 1e-6 * avant.surface) fail(`surface changée : ${avant.surface} → ${apres.surface} m²`);
  const ecart = Math.max(boiteAvant.min.distanceTo(boiteApres.min), boiteAvant.max.distanceTo(boiteApres.max));
  if (ecart > 1e-5) fail(`boîte englobante déplacée de ${(ecart * 1000).toFixed(3)} mm`);
  if (new Set(fondus.map((f) => f.material.uuid)).size !== materiauxAvant.size) fail('des matériaux ont disparu au regroupement');
  if (!failed) ok(`regroupement : ${avant.aplatis} triangles aplatis retirés (${(100 * avant.aplatis / avant.triangles).toFixed(1)} %), surface, boîte et matériaux inchangés`);
}

if (failed) process.exit(1);
