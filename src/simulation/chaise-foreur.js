// Chaise du foreur : chaise de bureau haute « style chaise d'ordinateur » (chaise de dessinateur), pour le foreur
// assis devant la console de la foreuse dans la galerie. Base en étoile à cinq branches sur roulettes doubles, vérin
// à gaz (tube noir, tige chromée), mécanisme sous l'assise, assise et dossier rembourrés (tissu noir un peu grisé par
// l'usure), support lombaire, deux accoudoirs en T et anneau repose-pieds chromé tenu au vérin par trois rayons.
//
// Repère : origine au sol, au centre de la base ; y vers le haut ; le devant de la chaise est vers +z (le foreur
// assis regarde vers +z). Dimensions réelles, en mètres. Géométries simples et peu de segments (téléphone) : moins de
// 4000 triangles en tout. Le dessus de l'assise reste libre (le personnage y est assis) et le dossier ne dépasse pas
// de plus de 0,05 m vers l'avant le bord arrière de l'assise.
import * as THREE from 'three';

// Matières : tissu noir légèrement grisé (usure), chrome, plastique noir.
const TISSU = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.9, metalness: 0 });
const CHROME = new THREE.MeshStandardMaterial({ color: 0xd9dbde, roughness: 0.25, metalness: 1 });
const PLASTIQUE = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.6, metalness: 0 });

// Dimensions (m)
const R_BASE = 0.33; // rayon de l'étoile, du centre à l'axe des roulettes
const R_ROUE = 0.025; // rayon d'une roulette
const ASSISE = { l: 0.48, p: 0.46, e: 0.08, r: 0.07 }; // largeur (x), profondeur (z), épaisseur, rayon des coins
const DOSSIER = { l: 0.45, h: 0.50, e: 0.07, r: 0.09, dy: 0.30, inclinaison: 0.17 }; // dy : centre au-dessus de l'assise
const REPOSE = { y: 0.36, rayon: 0.23, tube: 0.011 };

/** Maillage avec ombres portées et reçues. */
function maille(geo, mat, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Boîte aux coins arrondis (vue de dessus) et aux arêtes biseautées : rectangle arrondi l × p extrudé sur la
 *  hauteur h, centré sur l'origine (l selon x, h selon y, p selon z). */
function boiteArrondie(l, h, p, r, biseau = 0.012) {
  const a = l / 2 - biseau, b = p / 2 - biseau, rr = Math.min(r, a, b);
  const f = new THREE.Shape();
  f.moveTo(-a + rr, -b);
  f.lineTo(a - rr, -b); f.quadraticCurveTo(a, -b, a, -b + rr);
  f.lineTo(a, b - rr); f.quadraticCurveTo(a, b, a - rr, b);
  f.lineTo(-a + rr, b); f.quadraticCurveTo(-a, b, -a, b - rr);
  f.lineTo(-a, -b + rr); f.quadraticCurveTo(-a, -b, -a + rr, -b);
  const geo = new THREE.ExtrudeGeometry(f, {
    depth: Math.max(h - 2 * biseau, 0.001), bevelEnabled: true, bevelThickness: biseau, bevelSize: biseau,
    bevelSegments: 2, curveSegments: 4,
  });
  geo.rotateX(-Math.PI / 2); // l'extrusion (z) devient la hauteur (y)
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Cylindre (ou tube) d'axe y, de y0 à y1. */
function cylindre(r, y0, y1, mat, parent, seg = 12, rHaut = r) {
  return maille(new THREE.CylinderGeometry(rHaut, r, y1 - y0, seg), mat, parent, 0, (y0 + y1) / 2, 0);
}

/** Barre de section rectangulaire l × e entre deux points (repère du parent). */
function barre(a, b, l, e, mat, parent) {
  const d = new THREE.Vector3().subVectors(b, a);
  const m = maille(new THREE.BoxGeometry(l, e, d.length()), mat, parent);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()); // axe z de la boîte selon a → b
  return m;
}

/** Roulette double (deux petites roues noires de part et d'autre d'un corps), axe des roues selon x local. */
function roulette(parent) {
  const g = new THREE.Group();
  const roue = new THREE.CylinderGeometry(R_ROUE, R_ROUE, 0.016, 12).rotateZ(Math.PI / 2);
  maille(roue, PLASTIQUE, g, -0.012, R_ROUE, 0.006);
  maille(roue, PLASTIQUE, g, 0.012, R_ROUE, 0.006);
  maille(new THREE.BoxGeometry(0.010, 0.034, 0.040), PLASTIQUE, g, 0, R_ROUE + 0.006, 0.004); // corps / capot
  cylindre(0.006, R_ROUE + 0.02, R_ROUE + 0.045, CHROME, g, 6); // pivot
  parent.add(g);
  return g;
}

/**
 * Crée la chaise du foreur.
 * @param {{ hauteurAssise?: number }} options hauteur du dessus du coussin, depuis le sol (m)
 * @returns {{ objet: THREE.Group, assise: THREE.Vector3, repose: { y: number, rayon: number } }}
 */
export function creerChaise({ hauteurAssise = 0.75 } = {}) {
  const h = hauteurAssise;
  const objet = new THREE.Group();
  objet.name = 'chaise-foreur';

  // --- Base en étoile : moyeu, cinq branches qui descendent vers les roulettes ---
  const yMoyeu = 0.10;
  cylindre(0.045, yMoyeu - 0.04, yMoyeu + 0.03, PLASTIQUE, objet, 12, 0.038);
  const yBout = R_ROUE * 2 + 0.045; // dessus du pivot de roulette
  for (let k = 0; k < 5; k++) {
    const ang = (k / 5) * Math.PI * 2 + Math.PI / 5; // une branche vers l'arrière, deux vers l'avant
    const dx = Math.sin(ang), dz = Math.cos(ang);
    // branche : profil effilé (plus haute près du moyeu), légèrement en pente
    barre(new THREE.Vector3(dx * 0.03, yMoyeu - 0.005, dz * 0.03),
      new THREE.Vector3(dx * (R_BASE - 0.005), yBout + 0.012, dz * (R_BASE - 0.005)), 0.045, 0.03, PLASTIQUE, objet);
    // embout au bout de la branche (logement du pivot)
    maille(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 10), PLASTIQUE, objet, dx * R_BASE, yBout + 0.01, dz * R_BASE);
    const ro = roulette(objet);
    ro.position.set(dx * R_BASE, 0, dz * R_BASE);
    ro.rotation.y = ang + 0.6 * (k % 2 ? 1 : -1); // roulettes orientées un peu au hasard
  }

  // --- Vérin à gaz : tube noir, tige chromée, cache ---
  const ySousAssise = h - ASSISE.e; // dessous du coussin
  const yMeca = ySousAssise - 0.05; // dessous du mécanisme
  const yTube = Math.max(REPOSE.y + 0.07, Math.min(0.46, yMeca - 0.06));
  cylindre(0.028, yMoyeu + 0.02, yTube, PLASTIQUE, objet, 14);
  cylindre(0.014, yTube - 0.02, yMeca + 0.005, CHROME, objet, 10);
  cylindre(0.03, yTube - 0.005, yTube + 0.008, PLASTIQUE, objet, 14); // bague du haut du tube

  // --- Anneau repose-pieds chromé, collier sur le tube, trois rayons ---
  const anneau = maille(new THREE.TorusGeometry(REPOSE.rayon, REPOSE.tube, 6, 40), CHROME, objet, 0, REPOSE.y, 0);
  anneau.rotation.x = Math.PI / 2;
  cylindre(0.036, REPOSE.y - 0.025, REPOSE.y + 0.02, PLASTIQUE, objet, 12); // collier (molette de serrage)
  for (let k = 0; k < 3; k++) {
    const ang = (k / 3) * Math.PI * 2;
    const dx = Math.sin(ang), dz = Math.cos(ang);
    barre(new THREE.Vector3(dx * 0.03, REPOSE.y, dz * 0.03),
      new THREE.Vector3(dx * (REPOSE.rayon - 0.004), REPOSE.y, dz * (REPOSE.rayon - 0.004)), 0.016, 0.010, CHROME, objet);
  }

  // --- Mécanisme sous l'assise : plaque, boîtier, manette de réglage ---
  maille(new THREE.BoxGeometry(0.26, 0.012, 0.26), PLASTIQUE, objet, 0, ySousAssise - 0.006, 0.01);
  maille(new THREE.BoxGeometry(0.15, 0.038, 0.17), PLASTIQUE, objet, 0, yMeca + 0.019, 0);
  barre(new THREE.Vector3(0.07, yMeca + 0.02, 0.03), new THREE.Vector3(0.21, yMeca + 0.005, 0.07), 0.010, 0.008, CHROME, objet);
  maille(new THREE.SphereGeometry(0.014, 8, 6), PLASTIQUE, objet, 0.215, yMeca + 0.004, 0.072); // pommeau

  // --- Assise rembourrée ---
  const coussin = maille(boiteArrondie(ASSISE.l, ASSISE.e, ASSISE.p, ASSISE.r, 0.02), TISSU, objet, 0, h - ASSISE.e / 2, 0);
  coussin.name = 'assise';
  const zArriereAssise = -ASSISE.p / 2;

  // --- Dossier rembourré, incliné vers l'arrière, avec support lombaire ---
  const dos = new THREE.Group();
  dos.position.set(0, h + DOSSIER.dy, zArriereAssise - 0.045);
  dos.rotation.x = -DOSSIER.inclinaison; // le haut part vers l'arrière (−z)
  objet.add(dos);
  maille(boiteArrondie(DOSSIER.l, DOSSIER.e, DOSSIER.h, DOSSIER.r, 0.02), TISSU, dos).rotation.x = Math.PI / 2;
  // coque arrière en plastique
  maille(boiteArrondie(DOSSIER.l - 0.03, 0.02, DOSSIER.h - 0.03, DOSSIER.r, 0.006), PLASTIQUE, dos, 0, 0, -DOSSIER.e / 2 - 0.006)
    .rotation.x = Math.PI / 2;
  // support lombaire : bourrelet horizontal sur le bas du devant du dossier
  const lomb = maille(new THREE.CylinderGeometry(0.035, 0.035, DOSSIER.l - 0.07, 12, 1).rotateZ(Math.PI / 2),
    TISSU, dos, 0, -0.10, DOSSIER.e / 2 - 0.02);
  lomb.scale.set(1, 1.6, 0.55);
  // tige du dossier : derrière le dossier jusque sous l'assise, puis vers l'avant jusqu'au mécanisme
  const ancreDos = new THREE.Vector3(0, -DOSSIER.h / 2 - 0.10, -DOSSIER.e / 2 - 0.03);
  barre(new THREE.Vector3(0, 0.02, -DOSSIER.e / 2 - 0.03), ancreDos, 0.05, 0.012, PLASTIQUE, dos);
  dos.updateMatrix();
  const coude = ancreDos.clone().applyMatrix4(dos.matrix);
  barre(coude, new THREE.Vector3(0, coude.y, -0.06), 0.05, 0.014, PLASTIQUE, objet);
  maille(new THREE.BoxGeometry(0.06, 0.03, 0.03), PLASTIQUE, objet, 0, coude.y, coude.z); // coude
  maille(new THREE.SphereGeometry(0.018, 8, 6), PLASTIQUE, objet, 0.035, coude.y, coude.z + 0.03); // molette

  // --- Accoudoirs en T : bras sous l'assise, montant, manchette ---
  const xAcc = ASSISE.l / 2 + 0.035, zAcc = -0.04, yManchette = h + 0.21;
  for (const s of [-1, 1]) {
    barre(new THREE.Vector3(s * 0.06, ySousAssise - 0.025, zAcc), new THREE.Vector3(s * xAcc, ySousAssise - 0.025, zAcc),
      0.045, 0.014, PLASTIQUE, objet);
    maille(new THREE.BoxGeometry(0.035, yManchette - ySousAssise + 0.02, 0.05), PLASTIQUE, objet,
      s * xAcc, (yManchette + ySousAssise) / 2 - 0.02, zAcc);
    maille(boiteArrondie(0.075, 0.028, 0.25, 0.03, 0.008), PLASTIQUE, objet, s * xAcc, yManchette + 0.012, zAcc + 0.02);
  }

  return {
    objet,
    assise: new THREE.Vector3(0, h, 0),
    repose: { y: REPOSE.y, rayon: REPOSE.rayon },
  };
}
