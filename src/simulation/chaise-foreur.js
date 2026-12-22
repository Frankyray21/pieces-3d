// Chaise du foreur : chaise de bureau haute « style chaise d'ordinateur » (chaise de dessinateur), pour le foreur
// assis devant la console de la foreuse dans la galerie. Base en étoile à cinq branches sur roulettes doubles à chape,
// vérin à gaz (tube noir, soufflet, tige chromée), mécanisme sous l'assise avec levier de réglage, assise et dossier
// rembourrés à passepoil (tissu noir usé : plus clair et lustré là où l'on s'assoit), support lombaire, deux
// accoudoirs en T et anneau repose-pieds chromé tenu au vérin par trois rayons. La chaise vit sous terre : poussière
// grise de roche sur le dessus de la base et sur les roulettes.
//
// Repère : origine au sol, au centre de la base ; y vers le haut ; le devant de la chaise est vers +z (le foreur
// assis regarde vers +z). Dimensions réelles, en mètres. Géométries simples et peu de segments (téléphone) : moins de
// 5000 triangles en tout. Textures : deux petites CanvasTexture générées ici (tissu 128 px, poussière 64 px), aucun
// fichier image. Le dessus de l'assise reste libre (le personnage y est assis) et le dossier ne dépasse pas de plus
// de 0,05 m vers l'avant le bord arrière de l'assise.
import * as THREE from 'three';

// --- Petites textures générées (seulement dans un navigateur) ---

/** Générateur pseudo-aléatoire reproductible (même usure à chaque chargement). */
function alea(graine) {
  let s = graine >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Tissu noir usé, vu de dessus (u selon la largeur, v de l'avant vers l'arrière) : trame fine, zone d'appui plus
 *  claire et lustrée au centre, bord avant frotté par les cuisses, quelques grains de poussière. Renvoie la carte de
 *  couleur et la carte de rugosité (canal vert : plus lisse là où le tissu est lustré). */
function texturesTissu() {
  if (typeof document === 'undefined') return {};
  const N = 128, hasard = alea(7);
  const coul = document.createElement('canvas'), rug = document.createElement('canvas');
  coul.width = coul.height = rug.width = rug.height = N;
  const cc = coul.getContext('2d'), cr = rug.getContext('2d');
  const ic = cc.createImageData(N, N), ir = cr.createImageData(N, N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N - 0.5, v = (j + 0.5) / N - 0.5; // j = 0 : arrière (haut de l'image)
      // usure : ellipse d'appui un peu en arrière du centre, bande au bord avant
      const appui = Math.max(0, 1 - Math.hypot(u / 0.34, (v + 0.06) / 0.30));
      const bordAvant = Math.max(0, 1 - Math.abs(v - 0.47) / 0.07) * (1 - Math.abs(u) * 1.6);
      const usure = Math.min(1, appui * appui * (3 - 2 * appui) + 0.5 * Math.max(0, bordAvant));
      const trame = ((i + j) % 2 ? 2 : -2) + ((i >> 1) % 2 ? 1 : -1) + (hasard() - 0.5) * 5;
      let g = 30 + usure * 26 + trame; // noir grisé, plus clair au centre
      const poussiere = hasard() < 0.006 ? 8 + hasard() * 12 : 0;
      g += poussiere;
      const k = (j * N + i) * 4;
      ic.data[k] = g; ic.data[k + 1] = g + 1; ic.data[k + 2] = g + 4; ic.data[k + 3] = 255;
      const r = 245 - usure * 80 + (hasard() - 0.5) * 12;
      ir.data[k] = ir.data[k + 1] = ir.data[k + 2] = r; ir.data[k + 3] = 255;
    }
  }
  cc.putImageData(ic, 0, 0); cr.putImageData(ir, 0, 0);
  const map = new THREE.CanvasTexture(coul), roughnessMap = new THREE.CanvasTexture(rug);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, roughnessMap]) { t.anisotropy = 4; t.needsUpdate = true; }
  return { map, roughnessMap };
}

/** Poussière de roche : grains gris clairs sur fond sombre, à répéter sur la base et les roulettes. */
function texturePoussiere() {
  if (typeof document === 'undefined') return null;
  const N = 64, hasard = alea(31);
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const c = cv.getContext('2d'), im = c.createImageData(N, N);
  for (let k = 0; k < N * N; k++) {
    const g = 120 + hasard() * 70 - (hasard() < 0.25 ? 70 : 0); // gris roche, quelques trous plus sombres
    im.data[k * 4] = g; im.data[k * 4 + 1] = g * 0.98; im.data[k * 4 + 2] = g * 0.95; im.data[k * 4 + 3] = 255;
  }
  c.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

// --- Matières ---
// Tissu noir usé (carte projetée de dessus, voir uvDessus) ; chrome poli (reflets de scene.environment, que scene.js
// pose pour toute la simulation) ; plastique noir ; plastique de la base couvert de poussière : la couleur par sommet
// dose la poussière (beaucoup sur les faces tournées vers le haut, presque rien dessous) et multiplie les grains.
const TEX_TISSU = texturesTissu();
const TISSU = new THREE.MeshStandardMaterial({
  color: TEX_TISSU.map ? 0xffffff : 0x1d1f22, roughness: 1, metalness: 0, ...TEX_TISSU,
});
const CHROME = new THREE.MeshStandardMaterial({ color: 0xe4e6e9, roughness: 0.14, metalness: 1 });
const PLASTIQUE = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.55, metalness: 0 });
const TEX_POUSSIERE = texturePoussiere();
const BASE = new THREE.MeshStandardMaterial({
  color: 0xffffff, map: TEX_POUSSIERE, vertexColors: true, roughness: 0.8, metalness: 0,
});
const PASSEPOIL = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.75, metalness: 0 }); // cordon de tissu
const CAOUTCHOUC = new THREE.MeshStandardMaterial({ color: 0x0f1011, roughness: 0.85, metalness: 0 }); // soufflet

// Dimensions (m)
const R_BASE = 0.33; // rayon de l'étoile, du centre à l'axe des roulettes
const R_ROUE = 0.025; // rayon d'une roulette
const ASSISE = { l: 0.48, p: 0.46, e: 0.08, r: 0.07, biseau: 0.02 }; // largeur (x), profondeur (z), épaisseur, coins
const DOSSIER = { l: 0.45, h: 0.50, e: 0.07, r: 0.09, biseau: 0.02, dy: 0.30, inclinaison: 0.17 }; // dy : centre / assise
const REPOSE = { y: 0.36, rayon: 0.23, tube: 0.011 };

/** Dose de poussière par sommet (couleur multipliée par les grains de TEX_POUSSIERE) : forte sur les faces qui
 *  regardent le ciel, faible sur les flancs, nulle dessous. Sans texture (hors navigateur), gris uniforme. */
function poussiere(geo, fort = 0.3) {
  if (geo.attributes.color) return geo;
  const n = geo.attributes.normal, nb = n.count, col = new Float32Array(nb * 3);
  const hasard = alea(nb * 13 + 5);
  for (let k = 0; k < nb; k++) {
    const haut = Math.max(0, n.getY(k));
    const a = 0.03 + fort * haut * haut * (0.8 + 0.4 * hasard());
    col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = a;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** Maillage avec ombres portées et reçues (et poussière par sommet sur les pièces de la base). */
function maille(geo, mat, parent, x = 0, y = 0, z = 0) {
  if (mat === BASE) poussiere(geo);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Contour vu de dessus : rectangle a × b (demi-côtés) aux coins arrondis par des courbes quadratiques. */
function contour(chemin, a, b, rr) {
  chemin.moveTo(-a + rr, -b);
  chemin.lineTo(a - rr, -b); chemin.quadraticCurveTo(a, -b, a, -b + rr);
  chemin.lineTo(a, b - rr); chemin.quadraticCurveTo(a, b, a - rr, b);
  chemin.lineTo(-a + rr, b); chemin.quadraticCurveTo(-a, b, -a, b - rr);
  chemin.lineTo(-a, -b + rr); chemin.quadraticCurveTo(-a, -b, -a + rr, -b);
  return chemin;
}

/** Coordonnées de texture projetées de dessus (u selon x, v selon z, l'avant +z en bas de l'image) : la zone usée de
 *  la carte tombe au centre du coussin et les flancs reprennent les couleurs du bord, sans étirement bizarre. */
function uvDessus(geo, l, p) {
  const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let k = 0; k < pos.count; k++) {
    uv[k * 2] = pos.getX(k) / l + 0.5;
    uv[k * 2 + 1] = 0.5 - pos.getZ(k) / p;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** Boîte aux coins arrondis (vue de dessus) et aux arêtes biseautées : rectangle arrondi l × p extrudé sur la
 *  hauteur h, centré sur l'origine (l selon x, h selon y, p selon z). */
function boiteArrondie(l, h, p, r, biseau = 0.012) {
  const a = l / 2 - biseau, b = p / 2 - biseau, rr = Math.min(r, a, b);
  const geo = new THREE.ExtrudeGeometry(contour(new THREE.Shape(), a, b, rr), {
    depth: Math.max(h - 2 * biseau, 0.001), bevelEnabled: true, bevelThickness: biseau, bevelSize: biseau,
    bevelSegments: 2, curveSegments: 4,
  });
  geo.rotateX(-Math.PI / 2); // l'extrusion (z) devient la hauteur (y)
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Passepoil (cordon cousu) qui fait le tour d'une boiteArrondie(l, h, p, r, biseau) à la hauteur y de son repère :
 *  il suit le flanc extérieur du coussin, à moitié enfoncé dedans. */
function passepoil(l, p, r, biseau, y, rayon = 0.0055) {
  const a = l / 2 - biseau, b = p / 2 - biseau, rr = Math.min(r, a, b), d = biseau - rayon * 0.45;
  const pts = contour(new THREE.Path(), a + d, b + d, rr + d).getSpacedPoints(44);
  pts.pop(); // le dernier point répète le premier
  const courbe = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q.x, y, -q.y)), true);
  return new THREE.TubeGeometry(courbe, 44, rayon, 4, true);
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
  // axe z de la boîte selon a → b ; pour les branches de la base, axe y gardé au plus près de la verticale (le dessus
  // de la boîte reste le dessus : c'est lui qui prend la poussière)
  if (mat === BASE) m.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(b, a, new THREE.Vector3(0, 1, 0)));
  else m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
  return m;
}

// Géométries des roulettes, partagées par les cinq (poussière comprise : la dose ne dépend que de la normale).
const Y_CHAPE = 2 * R_ROUE + 0.006; // dessus de la chape
const DECALAGE = 0.018; // chasse : l'axe des roues est derrière le pivot (−z local), la roulette suit le mouvement
const GEO_ROULETTE = {
  roue: poussiere(new THREE.CylinderGeometry(R_ROUE, R_ROUE, 0.014, 10).rotateZ(Math.PI / 2), 0.45),
  moyeu: new THREE.CylinderGeometry(0.009, 0.009, 0.046, 8).rotateZ(Math.PI / 2), // axe et cache-moyeu
  // chape : demi-coquille au-dessus des deux roues, ouverte vers le bas (y' = r sin θ, z' = r cos θ après rotation)
  chape: poussiere(new THREE.CylinderGeometry(R_ROUE + 0.006, R_ROUE + 0.006, 0.034, 10, 1, false, 0.15, Math.PI - 0.3)
    .rotateZ(Math.PI / 2), 0.4),
  flasque: new THREE.BoxGeometry(0.010, 0.026, 0.040), // corps central entre les roues, sous la chape
  col: new THREE.CylinderGeometry(0.011, 0.013, 0.012, 10), // pivot sous l'embout de la branche
};

/** Roulette double : deux roues noires de part et d'autre d'un corps, chape par-dessus, pivot vertical. */
function roulette(parent) {
  const g = new THREE.Group();
  const G = GEO_ROULETTE;
  maille(G.roue, BASE, g, -0.0145, R_ROUE, -DECALAGE);
  maille(G.roue, BASE, g, 0.0145, R_ROUE, -DECALAGE);
  maille(G.moyeu, PLASTIQUE, g, 0, R_ROUE, -DECALAGE);
  maille(G.chape, BASE, g, 0, R_ROUE, -DECALAGE);
  maille(G.flasque, PLASTIQUE, g, 0, R_ROUE + 0.014, -DECALAGE * 0.6);
  maille(G.col, BASE, g, 0, Y_CHAPE + 0.004, 0);
  parent.add(g);
  return g;
}

/** Soufflet de caoutchouc (plis en accordéon) autour de la tige du vérin, de y0 à y1. */
function soufflet(y0, y1, rIn, rOut, plis, parent) {
  const pts = [];
  for (let k = 0; k <= plis * 2; k++) pts.push(new THREE.Vector2(k % 2 ? rOut : rIn, y0 + ((y1 - y0) * k) / (plis * 2)));
  return maille(new THREE.LatheGeometry(pts, 12), CAOUTCHOUC, parent);
}

/**
 * Crée la chaise du foreur.
 * @param {{ hauteurAssise?: number, reposePieds?: boolean }} options hauteur du dessus du coussin, depuis le sol (m) ;
 *   reposePieds : false pour une chaise de bureau basse, pieds au sol, sans anneau
 * @returns {{ objet: THREE.Group, assise: THREE.Vector3, repose: { y: number, rayon: number } }}
 */
export function creerChaise({ hauteurAssise = 0.75, reposePieds = true } = {}) {
  const h = hauteurAssise;
  const objet = new THREE.Group();
  objet.name = 'chaise-foreur';

  // --- Base en étoile : moyeu, cinq branches qui descendent vers les roulettes ---
  const yMoyeu = 0.10;
  cylindre(0.045, yMoyeu - 0.04, yMoyeu + 0.03, BASE, objet, 12, 0.038);
  const yBout = Y_CHAPE + 0.012; // bas de l'embout, juste au-dessus du pivot de la roulette
  for (let k = 0; k < 5; k++) {
    const ang = (k / 5) * Math.PI * 2 + Math.PI / 5; // une branche vers l'arrière, deux vers l'avant
    const dx = Math.sin(ang), dz = Math.cos(ang);
    // branche : légèrement en pente du moyeu vers l'embout
    barre(new THREE.Vector3(dx * 0.03, yMoyeu - 0.005, dz * 0.03),
      new THREE.Vector3(dx * (R_BASE - 0.005), yBout + 0.017, dz * (R_BASE - 0.005)), 0.045, 0.03, BASE, objet);
    // embout au bout de la branche (logement du pivot)
    maille(new THREE.CylinderGeometry(0.021, 0.023, 0.032, 10), BASE, objet, dx * R_BASE, yBout + 0.016, dz * R_BASE);
    const ro = roulette(objet);
    ro.position.set(dx * R_BASE, 0, dz * R_BASE);
    ro.rotation.y = ang + 0.6 * (k % 2 ? 1 : -1); // roulettes orientées un peu au hasard
  }

  // --- Vérin à gaz : cache conique sur le moyeu, tube noir, bague, soufflet, tige chromée ---
  const ySousAssise = h - ASSISE.e; // dessous du coussin
  const yMeca = ySousAssise - 0.05; // dessous du mécanisme
  // (chaise basse, sans anneau : le tube du vérin s'arrête sous le mécanisme)
  const yTube = Math.max(reposePieds ? REPOSE.y + 0.07 : yMoyeu + 0.10, Math.min(0.46, yMeca - 0.06));
  cylindre(0.034, yMoyeu + 0.025, yMoyeu + 0.07, PLASTIQUE, objet, 14, 0.029); // cache conique
  cylindre(0.028, yMoyeu + 0.02, yTube, PLASTIQUE, objet, 14);
  cylindre(0.014, yTube - 0.02, yMeca + 0.005, CHROME, objet, 12);
  cylindre(0.031, yTube - 0.006, yTube + 0.008, PLASTIQUE, objet, 14, 0.026); // bague chanfreinée du haut du tube
  soufflet(yTube + 0.008, yTube + 0.042, 0.0165, 0.022, 3, objet);

  // --- Anneau repose-pieds chromé, collier sur le tube, trois rayons (chaise haute seulement : reposePieds) ---
  if (reposePieds) {
    const anneau = maille(new THREE.TorusGeometry(REPOSE.rayon, REPOSE.tube, 6, 40), CHROME, objet, 0, REPOSE.y, 0);
    anneau.rotation.x = Math.PI / 2;
    cylindre(0.036, REPOSE.y - 0.025, REPOSE.y + 0.02, PLASTIQUE, objet, 12); // collier (molette de serrage)
    maille(new THREE.BoxGeometry(0.02, 0.026, 0.03), PLASTIQUE, objet, 0.038, REPOSE.y - 0.002, 0.0) // vis du collier
      .rotation.y = Math.PI / 2;
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2;
      const dx = Math.sin(ang), dz = Math.cos(ang);
      barre(new THREE.Vector3(dx * 0.03, REPOSE.y, dz * 0.03),
        new THREE.Vector3(dx * (REPOSE.rayon - 0.004), REPOSE.y, dz * (REPOSE.rayon - 0.004)), 0.016, 0.010, CHROME, objet);
    }
  }

  // --- Mécanisme sous l'assise : plaque (un peu enfoncée dans le coussin : pas de faces confondues), boîtier,
  //     levier de réglage de hauteur (tige chromée et palette) ---
  maille(new THREE.BoxGeometry(0.26, 0.012, 0.26), PLASTIQUE, objet, 0, ySousAssise - 0.004, 0.01);
  maille(boiteArrondie(0.15, 0.038, 0.17, 0.02, 0.006), PLASTIQUE, objet, 0, yMeca + 0.019, 0);
  barre(new THREE.Vector3(0.07, yMeca + 0.02, 0.03), new THREE.Vector3(0.20, yMeca + 0.008, 0.07), 0.008, 0.007, CHROME, objet);
  const palette = maille(new THREE.BoxGeometry(0.05, 0.010, 0.03), PLASTIQUE, objet, 0.215, yMeca + 0.006, 0.075);
  palette.rotation.y = -0.3;

  // --- Assise rembourrée, passepoil au bord du dessus ---
  const coussin = maille(uvDessus(boiteArrondie(ASSISE.l, ASSISE.e, ASSISE.p, ASSISE.r, ASSISE.biseau), ASSISE.l, ASSISE.p),
    TISSU, objet, 0, h - ASSISE.e / 2, 0);
  coussin.name = 'assise';
  maille(passepoil(ASSISE.l, ASSISE.p, ASSISE.r, ASSISE.biseau, ASSISE.e / 2 - ASSISE.biseau), PASSEPOIL, coussin);
  const zArriereAssise = -ASSISE.p / 2;

  // --- Dossier rembourré, incliné vers l'arrière, avec passepoil et support lombaire ---
  const dos = new THREE.Group();
  dos.position.set(0, h + DOSSIER.dy, zArriereAssise - 0.045);
  dos.rotation.x = -DOSSIER.inclinaison; // le haut part vers l'arrière (−z)
  objet.add(dos);
  const coussinDos = maille(uvDessus(boiteArrondie(DOSSIER.l, DOSSIER.e, DOSSIER.h, DOSSIER.r, DOSSIER.biseau),
    DOSSIER.l, DOSSIER.h), TISSU, dos);
  coussinDos.rotation.x = Math.PI / 2; // l'épaisseur (y) passe en z : le dessus du coussin devient le devant
  maille(passepoil(DOSSIER.l, DOSSIER.h, DOSSIER.r, DOSSIER.biseau, DOSSIER.e / 2 - DOSSIER.biseau), PASSEPOIL, coussinDos);
  // coque arrière en plastique
  maille(boiteArrondie(DOSSIER.l - 0.03, 0.02, DOSSIER.h - 0.03, DOSSIER.r, 0.006), PLASTIQUE, dos, 0, 0, -DOSSIER.e / 2 - 0.006)
    .rotation.x = Math.PI / 2;
  // support lombaire : bourrelet horizontal sur le bas du devant du dossier
  const lomb = maille(uvDessus(new THREE.CylinderGeometry(0.035, 0.035, DOSSIER.l - 0.07, 12, 1).rotateZ(Math.PI / 2),
    DOSSIER.l, 0.2), TISSU, dos, 0, -0.10, DOSSIER.e / 2 - 0.02);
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
