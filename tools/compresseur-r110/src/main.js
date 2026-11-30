// Compresseur double R-110 (MRI) : modèle 3D, rendu « chantier » ultraréaliste.
// Le dossier « 40 COMPRESSEUR DOUBLE R-110 » ne contient que le toit (403112200 à 403112205) et trois
// plaques du frame (404082856 à 404082858) : le reste reprend la construction du R-55 allongée à la
// longueur du toit, avec deux groupes compresseur + moteur (formes simplifiées, positions estimées).
// Unités : pouces. Axe X = longueur, Y = hauteur (0 = dessus du frame), Z = largeur.
// Côté -Z = côté garde-courroie et cadrans (vue du plan 35290000).
// Version 2 : matériaux PBR usés (peinture rouge délavée, éclats, rouille, huile, boue grise séchée plus
// épaisse vers le bas, poussière de roc sur les dessus), détails de quincaillerie (boulons, soudures,
// ailettes, pneus à crampons) et export GLB en mètres pour le jeu et Unreal.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { setUse } from './salissure.js';

// ---------- Scène (galerie de mine : sombre, éclairage DEL) ----------
const app = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1c1d1f);
scene.fog = new THREE.Fog(0x1c1d1f, 500, 1300);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.38;

const camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 30;
controls.maxDistance = 900;

scene.add(new THREE.HemisphereLight(0xd9e2ee, 0x3b3833, 0.55));
const sun = new THREE.DirectionalLight(0xfff3e2, 2.7);   // projecteur DEL du chantier
sun.position.set(130, 230, 150);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 750 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.4;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xbfd0ff, 0.55);
fill.position.set(-170, 80, -150);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 0.5);
rim.position.set(-40, 120, 220);
scene.add(rim);

const GROUND_Y = -28.5;

const root = new THREE.Group();
root.name = 'SM_Compresseur_R110';
scene.add(root);

// ---------- Matériaux usés ----------
// Familles de peinture/métal ; chaque famille a des variantes selon la hauteur (bas = boue épaisse).
const TILE = 36; // une tuile de texture = 36 po (0,9 m)
const TIERS = {
  dessus: { dust: 0, mud: 0.25, crust: 0.05, streaks: 0.35 },
  haut: { dust: 0, mud: 0.12, crust: 0, streaks: 0.6 },
  mi: { dust: 0, mud: 0.5, crust: 0, streaks: 0.5 },
  bas: { dust: 0, mud: 0.85, crust: 0.15, streaks: 0.25 },
};
const FAM = {
  rouge: { base: 0x8a1f17, fade: 0.6, wear: 0.55, rust: 0.45, oil: 0.25, rough: 0.58, seed: 11 },
  jaune: { base: 0xc8960f, fade: 0.45, wear: 0.75, rust: 0.5, oil: 0.3, rough: 0.55, seed: 23 },
  acier: { base: 0x2b2e31, fade: 0.2, wear: 0.4, rust: 0.55, oil: 0.5, rough: 0.55, seed: 31 },
  zinc: { base: 0x8f9396, metal: true, wear: 0.3, rust: 0.4, oil: 0.35, rough: 0.5, seed: 41 },
  pneu: { base: 0x1a1a19, rubber: true, wear: 0, rust: 0, oil: 0.2, seed: 51 },
  tole: { base: 0x5d5f60, metal: true, wear: 0.5, rust: 0.6, oil: 0.45, rough: 0.55, seed: 61, checker: true },
};
const SINGLE = {
  moteur: { base: 0x46524c, fade: 0.35, wear: 0.45, rust: 0.6, oil: 0.45, dust: 0, mud: 0.2, streaks: 0.6, rough: 0.6, seed: 73, N: 512 },
  blocRouge: { base: 0x9a1d1a, fade: 0.35, wear: 0.5, rust: 0.4, oil: 0.85, dust: 0, mud: 0.15, streaks: 0.5, rough: 0.5, seed: 79, N: 512 },
  cuve: { base: 0x6d7175, fade: 0.2, wear: 0.3, rust: 0.25, oil: 0.3, dust: 0, mud: 0.15, rough: 0.5, seed: 87, N: 256 },
  bleu: { base: 0x27435c, fade: 0.35, wear: 0.35, rust: 0.25, oil: 0.6, dust: 0, mud: 0.15, rough: 0.5, seed: 71, N: 512 },
  fonte: { base: 0x26282a, fade: 0.15, wear: 0.3, rust: 0.3, oil: 0.9, dust: 0, mud: 0.1, rough: 0.5, seed: 83, N: 512 },
  inox: { base: 0x9a9ea1, metal: true, wear: 0.15, rust: 0.12, oil: 0.25, dust: 0, mud: 0.2, streaks: 0.6, rough: 0.38, seed: 97, N: 512 },
  galva: { base: 0x5f6467, metal: true, wear: 0.2, rust: 0.35, oil: 0.35, dust: 0, mud: 0.2, rough: 0.5, seed: 101, N: 512 },
  laiton: { base: 0x9c7a3a, metal: true, wear: 0.2, rust: 0.05, oil: 0.25, dust: 0, mud: 0.05, rough: 0.36, seed: 103, N: 256 },
  caoutchouc: { base: 0x161616, rubber: true, oil: 0.3, dust: 0, mud: 0.25, seed: 107, N: 512 },
  boyau: { base: 0x1b1b1a, rubber: true, oil: 0.2, dust: 0, mud: 0.4, seed: 109, N: 512 },
};
const PLAIN = {
  noir: { name: 'M_Plastique_Noir', color: 0x161616, roughness: 0.6, metalness: 0 },
  cadran: null, verre: { name: 'M_Verre_Cadran', color: 0xdfe6e8, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22 },
  chrome: { name: 'M_Lunette_Chrome', color: 0xb9bdc0, roughness: 0.28, metalness: 1 },
  aiguille: { name: 'M_Aiguille', color: 0x111111, roughness: 0.5, metalness: 0 },
  rougeVif: { name: 'M_Bouton_Rouge', color: 0xa8140d, roughness: 0.4, metalness: 0 },
  vert: { name: 'M_Voyant_Vert', color: 0x1f7a33, roughness: 0.3, metalness: 0, emissive: 0x0a3a14 },
  actionneur: { name: 'M_Actionneur_Bleu', color: 0x2a4f9a, roughness: 0.55, metalness: 0.1 },
  courroie: { name: 'M_Courroie', color: 0x141414, roughness: 0.85, metalness: 0 },
  creux: { name: 'M_Creux_Sombre', color: 0x050505, roughness: 1, metalness: 0 },
};
const SETS = {};
const matCache = {};
function M(key) {
  if (matCache[key]) return matCache[key];
  let m;
  const [fam, tier] = key.split('.');
  if (FAM[fam]) {
    const t = TIERS[tier || 'haut'];
    const s = SETS[key] ??= setUse({ ...FAM[fam], ...t, N: fam === 'rouge' ? 1024 : 512, seed: FAM[fam].seed + (tier ? tier.length * 13 : 0) });
    m = new THREE.MeshStandardMaterial({ name: `M_${fam}_${tier || 'haut'}`, ...s });
  } else if (SINGLE[key]) {
    const s = SETS[key] ??= setUse(SINGLE[key]);
    m = new THREE.MeshStandardMaterial({ name: `M_${key}`, ...s });
  } else if (key === 'cadran') {
    m = new THREE.MeshStandardMaterial({ name: 'M_Cadran', map: dialTex(), roughness: 0.55, metalness: 0 });
  } else if (key === 'logo') {
    m = new THREE.MeshStandardMaterial({ name: 'M_Logo_MRI', map: logoTex(), transparent: true, alphaTest: 0.35, roughness: 0.75, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  } else if (key === 'grille') {
    m = new THREE.MeshStandardMaterial({ name: 'M_Grille_Deployee', ...grilleTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, metalness: 0.2 });
  } else if (key === 'tresse') {
    m = new THREE.MeshStandardMaterial({ name: 'M_Boyau_Tresse_Inox', ...tresseTex(), metalness: 0.85, roughness: 0.42 });
  } else if (key === 'parker') {
    m = new THREE.MeshStandardMaterial({ name: 'M_Etiquette_Parker', map: parkerTex(), roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  } else if (key === 'plaque') {
    m = new THREE.MeshStandardMaterial({ name: 'M_Plaque_Signaletique', map: plaqueTex(), roughness: 0.45, metalness: 0.6 });
  } else {
    m = new THREE.MeshStandardMaterial(PLAIN[key] ?? { color: 0xff00ff });
  }
  return (matCache[key] = m);
}
// Textures dessinées : cadran de manomètre, logo MRI peint et usé, grille, plaque signalétique
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function dialTex() {
  const [c, x] = canvas(512); const R = 256;
  const g = x.createRadialGradient(R, R, 40, R, R, R); g.addColorStop(0, '#f1efe6'); g.addColorStop(1, '#d9d5c8');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.translate(R, R);
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  x.lineWidth = 18; x.strokeStyle = '#b3241b'; x.beginPath(); x.arc(0, 0, 196, a0 + (a1 - a0) * 0.75, a1); x.stroke();
  x.lineWidth = 18; x.strokeStyle = '#2f7a3a'; x.beginPath(); x.arc(0, 0, 196, a0 + (a1 - a0) * 0.45, a0 + (a1 - a0) * 0.62); x.stroke();
  x.strokeStyle = '#1a1a1a'; x.fillStyle = '#1a1a1a';
  for (let i = 0; i <= 40; i++) {
    const a = a0 + (a1 - a0) * i / 40, big = i % 5 === 0;
    x.lineWidth = big ? 5 : 2.5;
    x.beginPath(); x.moveTo(Math.cos(a) * (big ? 168 : 180), Math.sin(a) * (big ? 168 : 180)); x.lineTo(Math.cos(a) * 205, Math.sin(a) * 205); x.stroke();
    if (big) { x.font = '700 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i * 5), Math.cos(a) * 132, Math.sin(a) * 132); }
  }
  x.font = '700 30px Arial'; x.fillText('PSI', 0, 70); x.font = '22px Arial'; x.fillText('kPa x 100', 0, 104);
  // voile et taches sous le verre
  x.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(90,80,60,${Math.random() * 0.08})`; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 40, 0, 7); x.fill(); }
  return tex(c);
}
function logoTex() {
  const [c, x] = canvas(1024, 512);
  x.fillStyle = '#ece9e1'; x.font = '900 380px Arial Black, Arial, sans-serif'; x.textBaseline = 'middle';
  x.fillText('MRI', 40, 270);
  // usure : la peinture blanche part par petits éclats et rayures
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) { x.globalAlpha = 0.4 + Math.random() * 0.6; x.beginPath(); x.arc(Math.random() * 1024, Math.random() * 512, Math.random() ** 3 * 14 + 0.8, 0, 7); x.fill(); }
  x.lineWidth = 2;
  for (let i = 0; i < 70; i++) { const y = Math.random() * 512, X = Math.random() * 1024; x.beginPath(); x.moveTo(X, y); x.lineTo(X + 40 + Math.random() * 260, y + (Math.random() - 0.5) * 40); x.stroke(); }
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1;
  for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(110,105,96,${0.2 + Math.random() * 0.5})`; x.beginPath(); x.arc(Math.random() * 1024, 330 + Math.random() * 200, 2 + Math.random() * 18, 0, 7); x.fill(); }
  return tex(c);
}
function grilleTex() {
  // métal déployé (losanges) : canal alpha pour les trous
  const [c, x] = canvas(256); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#2a2b2c'; x.strokeStyle = '#fff';
  x.lineWidth = 7;
  for (let j = -1; j < 9; j++) for (let i = -1; i < 9; i++) {
    const cx = i * 32 + (j % 2 ? 16 : 0), cy = j * 32;
    x.strokeStyle = '#5a1712';
    x.beginPath(); x.moveTo(cx, cy - 16); x.lineTo(cx + 16, cy); x.lineTo(cx, cy + 16); x.lineTo(cx - 16, cy); x.closePath(); x.stroke();
  }
  const img = x.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) { const on = img.data[i] > 40; img.data[i + 3] = on ? 255 : 0; if (on) { img.data[i] = 92 + Math.random() * 30; img.data[i + 1] = 30 + Math.random() * 12; img.data[i + 2] = 24; } }
  x.putImageData(img, 0, 0);
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map: t };
}
// tresse d'acier inoxydable : brins croisés (u = longueur, v = tour), saleté dans les creux
function tresseTex() {
  const N = 256, [c, x] = canvas(N), [cn, xn] = canvas(N);
  const img = x.createImageData(N, N), nimg = xn.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = ((i + j) % 32) / 32, b = ((i - j + N * 4) % 32) / 32;
    const sa = Math.sin(a * Math.PI), sb = Math.sin(b * Math.PI);
    const top = ((Math.floor((i + j) / 32) + Math.floor((i - j + N * 4) / 32)) % 2) ? sa : sb;
    const fil = 0.75 + 0.25 * Math.sin(((i + j) % 8) / 8 * Math.PI * 2) * Math.sin(((i - j) % 8) / 8 * Math.PI);
    const k = (i + j * N) * 4, v = Math.max(0, top) * fil, sale = Math.random() * 0.25;
    const g = 70 + v * 150 - sale * 60;
    img.data[k] = g; img.data[k + 1] = g * 0.98; img.data[k + 2] = g * 0.94; img.data[k + 3] = 255;
    const dx = Math.cos(a * Math.PI) * 0.5, dy = Math.cos(b * Math.PI) * 0.5;
    nimg.data[k] = 128 + dx * 90; nimg.data[k + 1] = 128 + dy * 90; nimg.data[k + 2] = 230; nimg.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); xn.putImageData(nimg, 0, 0);
  const t = tex(c), n = tex(cn, false);
  for (const z of [t, n]) z.wrapS = z.wrapT = THREE.RepeatWrapping;
  return { map: t, normalMap: n };
}
function parkerTex() {
  const [c, x] = canvas(256, 64);
  x.fillStyle = '#2a2a28'; x.fillRect(0, 0, 256, 64);
  x.fillStyle = '#e8e4d8'; x.font = 'italic 700 44px Arial'; x.textBaseline = 'middle'; x.fillText('Parker', 40, 34);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(120,110,90,${Math.random() * 0.4})`; x.fillRect(Math.random() * 256, Math.random() * 64, 3 + Math.random() * 20, 2 + Math.random() * 6); }
  return tex(c);
}
function plaqueTex() {
  const [c, x] = canvas(512, 256);
  x.fillStyle = '#b4b7b6'; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#2a2c2e'; x.font = '700 34px Arial'; x.fillText('MACHINES ROGER INT.', 22, 50);
  x.font = '26px Arial';
  ['COMPRESSEUR R-110', 'DOUBLE', 'POIDS : ________', 'N° SÉRIE : ________'].forEach((t, i) => x.fillText(t, 22, 98 + i * 38));
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(60,58,52,${Math.random() * 0.25})`; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 256, 2 + Math.random() * 20, 0, 7); x.fill(); }
  return tex(c);
}

// ---------- Registre des pièces ----------
const PARTS = [];
const partById = {};
function part(id, info, explode = [0, 0, 0]) {
  const g = new THREE.Group();
  g.name = id;
  g.userData = { id, ...info, explode: new THREE.Vector3(...explode) };
  root.add(g);
  PARTS.push(g);
  partById[id] = g;
  return g;
}
// UV par projection selon la normale dominante : densité de texture constante (v = hauteur sur les faces verticales)
function boxUV(geo) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const p = geo.attributes.position, N = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  const ox = Math.random() * 7, oy = Math.random() * 7;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / TILE + ox; uv[i * 2 + 1] = v / TILE + oy;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
// mat : famille (« rouge », « acier »…) : la variante haut/mi/bas est choisie selon la hauteur réelle de la pièce.
// « rouge.dessus » force une variante.
function add(g, geo, mat, x = 0, y = 0, z = 0, keepUV = false) {
  if (!keepUV) boxUV(geo);
  const mesh = new THREE.Mesh(geo, PLACEHOLDER);
  mesh.userData.mat = mat;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.partId = g.userData?.id ?? g.name;
  g.add(mesh);
  return mesh;
}
const PLACEHOLDER = new THREE.MeshStandardMaterial();
const box = (w, h, d, r = 0.18) => r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.05, h / 2.05, d / 2.05)) : new THREE.BoxGeometry(w, h, d);
const cyl = (r, h, s = 32) => new THREE.CylinderGeometry(r, r, h, s);
function cylAx(r, h, axis, s = 32, r2 = r) {
  const g = new THREE.CylinderGeometry(r2, r, h, s);
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  return g;
}
const hexGeo = (af, h, axis = 'y') => cylAx(af / Math.sqrt(3), h, axis, 6);
// Boulon : tête hexagonale + rondelle, sortant selon l'axe (signe s)
function boulon(g, x, y, z, axis = 'y', s = 1, d = 0.5, mat = 'acier') {
  const o = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[axis].map(v => v * s);
  add(g, cylAx(d * 0.95, d * 0.12, axis, 16), mat, x + o[0] * d * 0.06, y + o[1] * d * 0.06, z + o[2] * d * 0.06);
  add(g, hexGeo(d * 1.5, d * 0.62, axis), mat, x + o[0] * d * 0.42, y + o[1] * d * 0.42, z + o[2] * d * 0.42);
}
function extrudeXY(pts, depth, holes = [], bevel = 0) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
  holes.forEach(h => s.holes.push(h));
  return new THREE.ExtrudeGeometry(s, bevel ? { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 } : { depth, bevelEnabled: false });
}
function plateXZ(pts, t) { const g = extrudeXY(pts, t); g.rotateX(Math.PI / 2); return g; }
function roundedRectPath(x, y, w, h, r) {
  const p = new THREE.Path();
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y);
  return p;
}
// Tuyau rigide suivant une polyligne (coudes au rayon rb)
function pipeGeo(points, r, rb = r * 3, radial = 16) {
  const P = points.map(p => new THREE.Vector3(...p));
  const path = new THREE.CurvePath();
  let prev = P[0].clone();
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], b = P[i], c = P[i + 1];
    const d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize();
    const k = Math.min(rb, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
    const p1 = b.clone().addScaledVector(d1, -k), p2 = b.clone().addScaledVector(d2, k);
    path.add(new THREE.LineCurve3(prev, p1));
    path.add(new THREE.QuadraticBezierCurve3(p1, b, p2));
    prev = p2;
  }
  path.add(new THREE.LineCurve3(prev, P[P.length - 1]));
  return new THREE.TubeGeometry(path, Math.max(24, P.length * 20), r, radial, false);
}
// Boyau souple annelé (spirale de renfort) suivant une courbe lisse
function boyauGeo(points, r, pas = 0.9, amp = 0.07, radial = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const L = curve.getLength(), seg = Math.max(40, Math.round(L / pas * 4));
  const geo = new THREE.TubeGeometry(curve, seg, r, radial, false);
  const pos = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const k = 1 + amp * Math.cos(i / seg * L / pas * Math.PI * 2);
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(k).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}
// Boyau à tresse d'acier inoxydable avec embouts sertis (photo de terrain)
function tresse(g, points, r = 0.85) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const L = curve.getLength();
  const geo = new THREE.TubeGeometry(curve, Math.max(30, Math.round(L * 1.5)), r, 14, false);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 1.6, uv.getY(i) * 2);
  add(g, geo, 'tresse', 0, 0, 0, true);
  for (const t of [0, 1]) {
    const p = curve.getPointAt(t), d = curve.getTangentAt(t).multiplyScalar(t ? 1 : -1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    const fer = add(g, cyl(r * 1.25, 2.2, 18), 'zinc', 0, 0, 0); fer.position.copy(p).addScaledVector(d, -0.6); fer.quaternion.copy(q);
    const ec = add(g, hexGeo(r * 2.9, 1.0), 'zinc', 0, 0, 0); ec.position.copy(p).addScaledVector(d, 0.9); ec.quaternion.copy(q);
  }
}
// Cordon de soudure le long d'un segment
function soudure(g, a, b, r = 0.22, mat = 'rouge') {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const geo = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 6, 6);
  // irrégularité du cordon
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getY(i) * 7.3) * 0.12 + Math.random() * 0.1); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = add(g, geo, mat, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = false;
  return m;
}

// ---------- Cotes principales ----------
// Longueur et largeur prises sur le toit R110 (403112200) : 3 plaques de 41 1/2 po = 124 1/2 po,
// 2 rangées de 27 9/32 po ; chanfrein avant de 13 1/8 x 4 11/16 po (plaques 403112201 et 403112202).
// Hauteur, frame et cage : construction du R-55 (aucun plan d'ensemble du R-110 dans le dossier).
const XR = -62.25;     // bout arrière (réservoir et cadrans)
const XF = 62.25;      // bout avant (compartiment électrique)
const XC = 49.125;     // début du chanfrein avant
const ZS = 27.6;       // demi-largeur structure
const ZF = 22.9;       // demi-largeur du bout avant chanfreiné
const H = 54.125;      // hauteur de la structure au-dessus du frame (comme le R-55)
const SKID_H = 9;      // hauteur du frame aux bouts
const PLAN = [[XR, -ZS], [XC, -ZS], [XF, -ZF], [XF, ZF], [XC, ZS], [XR, ZS]];
const PLAN_SKID = [[XR, -26.8], [XC + 1, -26.8], [XF, -22.2], [XF, 22.2], [XC + 1, 26.8], [XR, 26.8]];
// deux groupes compresseur + moteur, garde-courroie côté -Z (comme le R-55)
const UNITS = [{ n: 1, CX: -39, MX: -12 }, { n: 2, CX: 9.5, MX: 36.5 }];
const COMP_Z = 2;
function plateXZh(pts, t, holes = []) { const g = extrudeXY(pts, t, holes); g.rotateX(Math.PI / 2); return g; }

// =====================================================
// 1. FRAME (base, forme du R-55 allongée)
// =====================================================
{
  const g = part('frame', {
    titre: 'Frame R-110 (base)', num: '—', plan: 'Aucun plan d\'ensemble (construction du R-55 351233100)',
    mat: 'Acier 44W', poids: '', fidele: false,
    note: 'Base soudée allongée à la longueur du toit R110 (124 1/2 po). Ventre, traverses et pontage repris du frame du R-55.'
  }, [0, -18, 0]);
  const skid = new THREE.Shape(PLAN_SKID.map(p => new THREE.Vector2(p[0], p[1])));
  skid.holes.push(new THREE.Path(PLAN_SKID.map(([x, z]) => new THREE.Vector2(x + (x === XR ? 0.5 : x === XF ? -0.5 : 0), z * 0.982))));
  const sg = new THREE.ExtrudeGeometry(skid, { depth: SKID_H, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1 });
  sg.rotateX(Math.PI / 2); sg.translate(0, -0.12, 0);
  add(g, sg, 'rouge', 0, 0, 0);
  const belly = extrudeXY([[XR + 1, -SKID_H], [-10, -12.5], [10, -12.5], [XF - 1, -SKID_H]], 38, [], 0.15);
  add(g, belly, 'rouge', 0, 0, -19);
  add(g, plateXZ(PLAN_SKID.map(([x, z]) => [x + (x === XR ? 0.6 : x === XF ? -0.6 : 0), z * 0.98]), 0.375), 'tole.bas', 0, 0.38, 0);
  for (const x of [-45, -25, -5, 15, 35]) add(g, box(3, SKID_H - 1, 52, 0.1), 'rouge', x, -SKID_H / 2 - 0.4, 0);
  const tab = extrudeXY([[0, 0], [6, 0], [6, 3], [0, 3]], 1, [roundedRectPath(3.6, 0.8, 1.4, 1.4, 0.7)], 0.1);
  for (const sx of [-1, 1]) for (const z of [-22, 22]) add(g, tab, 'rouge', sx < 0 ? XR - 6 : XF, -6, z - 0.5);
  for (const z of [-26.6, 26.6]) soudure(g, [XR, 0.05, z], [XC, 0.05, z], 0.2);
  for (const x of [-52, -20, 12, 40]) for (const z of [-23, 23]) add(g, cyl(0.9, 0.5, 16), 'creux', x, 0.42, z, false);
}
// Plaques du dossier FRAME du R-110 (cotes des plans, emplacement estimé)
{
  const g = part('plaques', {
    titre: 'Plaques du frame R110', num: '404082856, 404082857, 404082858', plan: 'FRAME/404082856.pdf, 404082857.pdf, 404082858.pdf',
    mat: 'Acier 44W', poids: '41,2 lb, 12,0 lb, 10,8 lb', fidele: true,
    note: 'Cotes des plans : plaque 52 1/2 x 5 1/4 po à fente oblongue et 4 trous 3/8-16 UNC (404082856), plaque pliée en U de 50 po, ailes de 4 3/4 po, 2 7/8 po de large, 1/4 po (404082857), plat de 53 1/8 x 2 7/8 x 1/4 po (404082858). Les plans ne disent pas où elles vont : posées en travers du pontage, emplacement estimé.'
  }, [0, 8, 0]);
  // 404082856 : plaque 1/2 po avec fente (le long de z), bout arrière
  const slot = roundedRectPath(-23.6, -1.15, 47.2, 2.3, 1.15);
  const holes = [slot, ...[[-25.75, -2.0], [25.75, -2.0], [-25.75, 2.0], [25.75, 2.0]].map(([a, b]) => new THREE.Path().absarc(a, b, 0.17, 0, Math.PI * 2, true))];
  const p856 = add(g, extrudeXY([[-26.25, -2.625], [26.25, -2.625], [26.25, 2.625], [-26.25, 2.625]], 0.5, holes, 0.04), 'rouge', XR + 6, 0.38, 0);
  p856.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  // 404082857 : U de 50 po (ailes vers le haut) sous le compartiment avant
  const u = extrudeXY([[-25, 0], [25, 0], [25, 4.75], [24.75, 4.75], [24.75, 0.25], [-24.75, 0.25], [-24.75, 4.75], [-25, 4.75]], 2.875, [], 0.03);
  const m857 = add(g, u, 'rouge', XC - 3, 0.38, 0); m857.rotation.y = Math.PI / 2; m857.position.x = XC - 3 - 1.4375;
  // 404082858 : plat entre les deux groupes
  add(g, box(2.875, 0.25, 53.125, 0.04), 'rouge', -24.5, 0.5, 0);
}

// =====================================================
// 2. STRUCTURE (35283110)
// =====================================================
{
  const g = part('structure', {
    titre: 'Structure (cage)', num: '—', plan: 'Aucun plan (construction du R-55 35283110, toit R110)',
    mat: 'Acier 44W', poids: '', fidele: false,
    note: 'Cage soudée de 124 1/2 x 55 1/4 po (empreinte du toit R110), hauteur reprise du R-55 (54 1/8 po). Bout avant chanfreiné comme sur les plaques 403112201 et 403112202.'
  });
  const P = 3; // poteaux en tube carré 3 po
  const posts = [[XR + 1.5, -ZS + 1.5], [XR + 1.5, ZS - 1.5], [XC, -ZS + 1.5], [XC, ZS - 1.5], [XF - 1.5, -ZF + 1.5], [XF - 1.5, ZF - 1.5]];
  posts.forEach(([x, z]) => {
    add(g, box(P, H, P, 0.3), 'rouge', x, H / 2, z);
    // soudures au pied et en tête
    for (const y of [0.25, H - 4.2]) {
      soudure(g, [x - 1.55, y, z - 1.55], [x + 1.55, y, z - 1.55], 0.22);
      soudure(g, [x - 1.55, y, z + 1.55], [x + 1.55, y, z + 1.55], 0.22);
      soudure(g, [x - 1.55, y, z - 1.55], [x - 1.55, y, z + 1.55], 0.22);
      soudure(g, [x + 1.55, y, z - 1.55], [x + 1.55, y, z + 1.55], 0.22);
    }
  });
  const rail = (x1, z1, x2, z2, h, y, th = 0.5) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const r = add(g, box(len, h, th, 0.12), 'rouge', (x1 + x2) / 2, y, (z1 + z2) / 2);
    r.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
  };
  const outline = [...PLAN, PLAN[0]];
  for (let i = 0; i < outline.length - 1; i++) {
    const [x1, z1] = outline[i], [x2, z2] = outline[i + 1];
    rail(x1, z1, x2, z2, 4, H - 2, 0.75);
    rail(x1, z1, x2, z2, 3, 1.5, 0.75);
  }
  rail(XC, -ZS, XC, ZS, 4, H - 2, 0.75);
  for (const y of [24.5, 34.75]) {
    add(g, plateXZ([[XC + 1.5, -ZS + 1], [XC + 1.5, ZS - 1], [XF - 1, ZF], [XF - 1, -ZF]], 0.25), 'rouge', 0, y, 0);
  }
  const endWall = (w, h) => extrudeXY([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0.5, [
    roundedRectPath(-w / 2 + 4, 5, w - 8, h * 0.42, 6),
    roundedRectPath(-w / 2 + 4, h * 0.42 + 10, w - 8, h * 0.58 - 15, 6),
  ], 0.08);
  const wr = add(g, endWall(2 * ZS - 6, H - 4), 'rouge', XR + 0.5, 0, 0);
  wr.rotation.y = Math.PI / 2;
  const gus = extrudeXY([[0, 0], [9, 0], [0, 18]], 0.5, [(() => { const p = new THREE.Path(); p.moveTo(1.5, 2.5); p.lineTo(5.5, 2.5); p.lineTo(1.5, 11); p.closePath(); return p; })()], 0.06);
  for (const z of [-ZS + 0.25, ZS - 0.75]) {
    add(g, gus, 'rouge', XR + 3, 0, z);
    const gb = add(g, gus, 'rouge', XC - 1.5, 0, z); gb.rotation.y = Math.PI; gb.position.z = z + 0.5;
  }
  // plaque signalétique rivetée sur le poteau arrière
  const pl = add(g, new THREE.PlaneGeometry(7, 3.5), 'plaque', XR + 1.5, 20, ZS + 0.02, true);
  for (const [dx, dy] of [[-3.1, 1.4], [3.1, 1.4], [-3.1, -1.4], [3.1, -1.4]]) add(g, new THREE.SphereGeometry(0.16, 8, 6), 'acier', XR + 1.5 + dx, 20 + dy, ZS + 0.05);
  pl.castShadow = false;
}

// =====================================================
// 3. POUTRES (35283130 x2, 35283131)
// =====================================================
{
  const g = part('poutres', {
    titre: 'Poutres (beams)', num: '—', plan: 'Aucun plan (poutres du R-55 35283130 allongées)',
    mat: 'Acier 44W', poids: '', fidele: false,
    note: 'Comme sur le R-55 : deux poutres de côté à 24 1/2 po et une poutre centrale sous le joint du toit, allongées à la cage du R-110.'
  }, [0, 6, 0]);
  const L = XC - XR - 3, x0 = XR + 1.5 + L / 2;
  for (const z of [-ZS + 2, ZS - 2]) add(g, box(L, 6.5, 2, 0.2), 'rouge', x0, 24.5 + 3.25, z);
  add(g, box(L, 6.5, 2, 0.2), 'rouge', x0, H - 3.25 - 4, 0);
}

// =====================================================
// 4. TOIT R110 COMPLET (403112200 : plaques 403112201 à 403112205)
// =====================================================
{
  const g = part('toit', {
    titre: 'Toit R110 complet', num: '403112200 (403112201 à 403112205)', plan: 'TOIT R110/403112200.pdf',
    mat: 'Acier 44W 1/8 po', poids: '30,3 lb (cartouche)', fidele: true,
    note: 'Six plaques de 41 1/2 x 27 9/32 po (la 403112203 en double) : 3 sur la longueur, 2 sur la largeur. Bande de 6 po le long du joint central, pli de 3° (R 1/8). Chanfrein avant et encoche au joint sur 403112201 et 403112202 ; encoche de coin au bout arrière sur 403112204 et 403112205.'
  }, [0, 30, 0]);
  const PW = 41.5, PD = 27.28125, BAND = 6, T = 0.125, Y = H + 0.25 + T, A = 3 * Math.PI / 180;
  const pts = { // (u le long de x depuis le bout de la plaque, v depuis le joint)
    avantBande: [[0, 0], [26.7, 0], [26.7, 1.2], [28.7, 1.2], [28.7, 0], [PW, 0], [PW, BAND], [0, BAND]],
    avantAile: [[0, BAND], [PW, BAND], [PW, PD - 4.6875], [PW - 13.125, PD], [0, PD]],
    milBande: [[0, 0], [PW, 0], [PW, BAND], [0, BAND]],
    milAile: [[0, BAND], [PW, BAND], [PW, PD], [0, PD]],
    arrBande: [[1.2, 0], [PW, 0], [PW, BAND], [0, BAND], [0, 1.2], [1.2, 1.2]],
    arrAile: [[0, BAND], [PW, BAND], [PW, PD], [0, PD]],
  };
  // une plaque : bande plate + aile pliée de 3° vers le bas (égouttement vers l'extérieur)
  function plaque(type, x0, s, num) {
    const pg = new THREE.Group(); pg.name = `plaque-${num}`; pg.userData.id = 'toit'; g.add(pg);
    const map = q => q.map(([u, v]) => [x0 + u, s * v]);
    const ord = q => (s < 0 ? q.slice().reverse() : q);
    add(pg, plateXZ(ord(map(pts[type + 'Bande'])), T), 'rouge.dessus', 0, Y, 0);
    const aile = plateXZ(ord(pts[type + 'Aile'].map(([u, v]) => [x0 + u, s * (v - BAND)])), T);
    const m = add(pg, aile, 'rouge.dessus', 0, Y, s * BAND);
    m.rotation.x = s * A;
    // boulons aux coins (trous des plans)
    for (const [u, v] of [[1, 1.4], [PW - 1, 1.4], [1, PD - 1], [type === 'avant' ? PW - 15 : PW - 1, PD - 1]]) {
      const drop = v > BAND ? (v - BAND) * Math.tan(A) : 0;
      boulon(pg, x0 + u, Y + 0.02 - drop, s * v, 'y', 1, 0.4, 'acier.dessus');
    }
  }
  plaque('avant', XF - PW, -1, '403112201');
  plaque('avant', XF - PW, 1, '403112202');
  plaque('mil', XF - 2 * PW, -1, '403112203');
  plaque('mil', XF - 2 * PW, 1, '403112203');
  plaque('arr', XR, -1, '403112204');
  plaque('arr', XR, 1, '403112205');
}

// =====================================================
// 5. ANNEAUX DE LEVAGE (0106037 x4)
// =====================================================
{
  const g = part('anneaux', {
    titre: 'Anneaux de levage', num: '—', plan: 'Repris du R-55 (0106037)',
    mat: 'Acier 44W', poids: '', fidele: false, note: 'Aux quatre coins du haut, comme sur le R-55. Points de levage du compresseur.'
  }, [0, 10, 0]);
  const eye = extrudeXY([[0, -2.2], [4, -2.2], [5.2, 0], [4, 2.2], [0, 2.2]], 0.75, [roundedRectPath(2.4, -1.1, 2.2, 2.2, 1.1)], 0.08);
  for (const [x, z, flip] of [[XR, -ZS + 3, 1], [XR, ZS - 3.75, 1], [XF, -ZF + 3, 0], [XF, ZF - 3.75, 0]]) {
    const e = add(g, eye, 'jaune', x, H - 2, z);
    if (flip) { e.rotation.y = Math.PI; e.position.z += 0.75; }
  }
}

// =====================================================
// 6. VÉRINS / JACKS (35060501 x4)
// =====================================================
{
  const g = part('jacks', {
    titre: 'Jacks', num: '—', plan: 'Repris du R-55 (35060501)',
    mat: 'Jack, plaque et cornière', poids: '', fidele: false,
    note: 'Un jack à chaque coin, fixé sur la structure par une plaque boulonnée, comme sur le R-55. Manivelle sur le dessus.'
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const jg = new THREE.Group();
    const x = sx < 0 ? XR - 2.6 : XF + 2.6, z = sz * (sx < 0 ? 18 : 15);
    jg.position.set(x, 0, z);
    jg.userData.explodeDir = sx;
    jg.userData.id = 'jacks';
    g.add(jg);
    add(jg, box(3, 22, 3, 0.2), 'acier', 0, 5, 0);                                      // tube extérieur
    add(jg, box(3.6, 3.2, 3.6, 0.25), 'acier', 0, 16.6, 0);                             // boîtier d'engrenage
    const yb = GROUND_Y + 0.6, ht = -6 - yb;
    add(jg, box(2.4, ht, 2.4, 0.15), 'zinc', 0, yb + ht / 2, 0);                        // tube intérieur
    for (let k = 0; k < 4; k++) add(jg, cylAx(0.32, 2.45, 'x', 12), 'creux', 0, yb + 3 + k * 2.6, 0, false); // trous de goupille
    add(jg, box(7, 0.6, 7, 0.15), 'acier', 0, GROUND_Y + 0.3, 0);                        // semelle
    add(jg, box(2.8, 1.2, 2.8, 0.15), 'acier', 0, GROUND_Y + 1.2, 0);
    add(jg, box(0.5, 12, 6, 0.1), 'rouge', -sx * 1.75, 4, 0);                           // plaque 3112650
    for (const [dy, dz] of [[-4, -2], [-4, 2], [4, -2], [4, 2]]) boulon(jg, -sx * 2.0, 4 + dy, dz, 'x', sx, 0.45);
    // manivelle et poignée
    const crank = new THREE.Mesh(pipeGeo([[0, 18.2, 0], [0, 19.4, 0], [sx * 7, 19.4, 0], [sx * 7, 15.5, 0]], 0.38, 0.9, 10), PLACEHOLDER);
    boxUV(crank.geometry); crank.userData.mat = 'acier'; crank.castShadow = true; crank.userData.partId = 'jacks';
    jg.add(crank);
    add(jg, cylAx(0.6, 3.2, 'x', 14), 'noir', sx * 8.8, 15.5, 0);
  }
  g.traverse(o => { if (o.isMesh) o.userData.partId = 'jacks'; });
}

// =====================================================
// 7. BOÎTE À CADRANS (3110010)
// =====================================================
{
  const g = part('cadrans', {
    titre: 'Boîte à cadrans', num: '—', plan: 'Reprise du R-55 (3110010)',
    mat: 'Acier 44W 1/4 po', poids: '', fidele: false,
    note: 'Boîte de 19 x 18 1/2 x 8 po en haut du bout arrière, avec 4 manomètres, comme sur le R-55.'
  }, [0, 0, -18]);
  const x0 = XR + 2 + 9.5, y0 = 31 + 9.25, z0 = -ZS + 2 + 4;
  add(g, box(19, 18.5, 8, 0.35), 'rouge', x0, y0, z0);
  // auvent au-dessus des cadrans
  add(g, box(19.6, 0.25, 3, 0.08), 'rouge', x0, y0 + 9.4, z0 - 5.3);
  for (let i = 0; i < 4; i++) {
    const gx = x0 - 6.6 + i * 4.4, gy = y0 + 4.5, zf = z0 - 4;
    add(g, cylAx(2.0, 0.5, 'z', 32), 'chrome', gx, gy, zf - 0.25, false);
    add(g, cylAx(1.75, 0.9, 'z', 32), 'acier', gx, gy, zf - 0.45, false);
    const f = add(g, new THREE.CircleGeometry(1.65, 40), 'cadran', gx, gy, zf - 0.92, true); f.rotation.y = Math.PI; f.castShadow = false;
    const n = add(g, box(0.1, 1.35, 0.05, 0), 'aiguille', gx, gy, zf - 0.97, false);
    n.geometry.translate(0, 0.55, 0); n.rotation.z = 0.9 - i * 0.35; n.castShadow = false;
    const v = add(g, new THREE.CircleGeometry(1.7, 40), 'verre', gx, gy, zf - 1.02, true); v.rotation.y = Math.PI; v.castShadow = false;
  }
  // sélecteur, compteur d'heures, voyant
  add(g, cylAx(1.1, 1.0, 'z', 24), 'noir', x0 + 5.5, y0 - 4.5, z0 - 4.5, false);
  add(g, box(0.45, 1.8, 0.5, 0.08), 'noir', x0 + 5.5, y0 - 4.5, z0 - 5.1);
  add(g, box(3.5, 2.5, 1.2, 0.2), 'noir', x0 - 5, y0 - 5, z0 - 4.3, false);
  add(g, box(2.2, 0.9, 0.1, 0), 'verre', x0 - 5, y0 - 4.8, z0 - 4.95, false);
  add(g, cylAx(0.55, 0.8, 'z', 18), 'vert', x0, y0 - 5, z0 - 4.4, false);
  for (const [dx, dy] of [[-8.6, 8.4], [8.6, 8.4], [-8.6, -8.4], [8.6, -8.4]]) boulon(g, x0 + dx, y0 + dy, z0 - 4, 'z', -1, 0.4);
}

for (const { n, CX, MX } of UNITS) {
// =====================================================
// 8-10. DEUX GROUPES : SUPPORT, COMPRESSEUR, MOTEUR, GARDE-COURROIE (formes du R-55)
// =====================================================
{
  const g = part(`support${n}`, {
    titre: `Support compresseur ${n}`, num: '—', plan: 'Repris du R-55 (352100300)',
    mat: 'Acier 44W', poids: '', fidele: false,
    note: 'Base de 17 1/8 x 10 3/4 po soudée sur le frame, sous le compresseur, comme sur le R-55.'
  }, [0, -6, 0]);
  add(g, box(17.125, 2.25, 10.75, 0.15), 'rouge', CX, 1.6, COMP_Z);
  for (const dx of [-7, 7]) for (const dz of [-4, 4]) boulon(g, CX + dx, 2.75, COMP_Z + dz, 'y', 1, 0.55);
}
{
  const g = part(`compresseur${n}`, {
    titre: `Compresseur ${n} (bloc)`, num: '—', plan: 'Aucun plan dans le dossier R-110 (bloc du R-55)',
    mat: 'Fonte', poids: '', fidele: false,
    note: `Le R-110 a deux groupes compresseur + moteur. Bloc repris du R-55 (aspect d\'après la photo de terrain : rouge huileux, cylindres à ailettes serrées) ; position estimée (groupe ${n} ${n === 1 ? 'côté réservoir' : 'côté boîte électrique'}).`
  }, [0, 22, 0]);
  // carter
  add(g, new RoundedBoxGeometry(15, 11, 13, 3, 1.5), 'blocRouge', CX, 2.75 + 5.5, COMP_Z);
  add(g, cylAx(1.1, 0.4, 'z', 24), 'chrome', CX + 4, 5.5, COMP_Z + 6.6, false);          // voyant d'huile
  add(g, new THREE.CircleGeometry(0.9, 24), 'verre', CX + 4, 5.5, COMP_Z + 6.82, true);
  add(g, hexGeo(1.0, 0.6, 'z'), 'acier', CX - 4, 3.6, COMP_Z + 6.7);                     // bouchon de vidange
  add(g, cyl(0.7, 2.2, 16), 'noir', CX + 5, 15, COMP_Z + 4);                             // reniflard
  for (const a of [-0.75, 0, 0.75]) {
    const cg = new THREE.Group();
    cg.position.set(CX, 12, COMP_Z);
    cg.rotation.z = a;
    cg.userData.id = `compresseur${n}`;
    g.add(cg);
    add(cg, cyl(3, 9, 28), 'blocRouge', 0, 6, 0);
    for (let i = 0; i < 15; i++) add(cg, new RoundedBoxGeometry(8.2, 0.24, 8.2, 1, 0.1), 'blocRouge', 0, 2.2 + i * 0.58, 0, false);   // ailettes carrées serrées (photo)
    add(cg, new RoundedBoxGeometry(7.6, 2.4, 7.6, 2, 0.6), 'blocRouge', 0, 11.6, 0);
    for (let i = 0; i < 4; i++) add(cg, new RoundedBoxGeometry(7.9, 0.2, 7.9, 1, 0.08), 'blocRouge', 0, 13.0 + i * 0.4, 0, false); // ailettes de culasse
    for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2 + Math.PI / 4; boulon(cg, Math.cos(an) * 3.1, 12.8, Math.sin(an) * 3.1, 'y', 1, 0.45, 'acier'); }
  }
  // collecteur de refoulement
  const man = new THREE.Mesh(pipeGeo([[CX - 8.5, 19.5, COMP_Z], [CX, 23.4, COMP_Z], [CX + 8.5, 19.5, COMP_Z]], 0.9, 3), PLACEHOLDER);
  boxUV(man.geometry); man.userData.mat = 'galva'; man.castShadow = true; g.add(man);
  // volant (derrière le garde)
  const fw = add(g, cylAx(9, 2, 'z', 48), 'fonte', CX, 13, -14);
  for (let k = 0; k < 6; k++) { const s = add(g, box(1.2, 15, 0.6, 0.1), 'fonte', CX, 13, -15.2); s.rotation.z = k * Math.PI / 6; }
  add(g, cylAx(1.2, 10, 'z', 16), 'acier', CX, 13, -9, false);
  g.traverse(o => { if (o.isMesh) o.userData.partId = `compresseur${n}`; });
}

// =====================================================
// 9. MOTEUR ÉLECTRIQUE (approx.)
// =====================================================
{
  const g = part(`moteur${n}`, {
    titre: `Moteur électrique ${n}`, num: '—', plan: 'Aucun plan dans le dossier R-110 (moteur du R-55)',
    mat: 'Moteur TEFC à ailettes, gris-vert', poids: '', fidele: false,
    note: 'Aspect d\'après la photo de terrain (carcasse gris-vert à ailettes profondes, rouillée et poussiéreuse, anneau de levage). Entraîne son compresseur par courroies sous le garde. Position estimée.'
  }, [0, 0, 22]);
  const x = MX, y = 10;
  add(g, cylAx(7.6, 20, 'z', 48), 'moteur', x, y, 0);
  // ailettes de refroidissement longitudinales, profondes (photo de terrain)
  for (let k = 0; k < 40; k++) {
    const a = k / 40 * Math.PI * 2;
    if (Math.sin(a) < -0.7) continue; // pas d'ailettes sur les pattes
    const f = add(g, box(0.4, 2.2, 18.5, 0.08), 'moteur', x + Math.cos(a) * 8.6, y + Math.sin(a) * 8.6, 0.3, false);
    f.rotation.z = a - Math.PI / 2;
  }
  // flasques
  for (const z of [-10.2, 10.2]) add(g, cylAx(7.9, 1.2, 'z', 48), 'moteur', x, y, z);
  // capot de ventilateur avec ouïes (côté opposé à la poulie)
  add(g, cylAx(7.4, 5.5, 'z', 48, 7.8), 'moteur', x, y, 13.4);
  for (let k = 0; k < 10; k++) add(g, box(10.5 - Math.abs(k - 4.5) * 1.7, 0.45, 0.3, 0.05), 'creux', x, y - 4.5 + k * 1.0, 16.2, false);
  // pattes, boîte à bornes, anneau de levage, plaque
  for (const z of [-7, 7]) add(g, box(14, 1.6, 3, 0.2), 'moteur', x, 2.0, z);
  add(g, box(14, 1.5, 18, 0.2), 'acier', x, 0.75, 0);
  for (const dx of [-5.5, 5.5]) for (const z of [-7, 7]) boulon(g, x + dx, 2.8, z, 'y', 1, 0.5);
  add(g, box(6, 5, 7, 0.4), 'moteur', x, y + 9, 3);
  add(g, box(5.4, 0.4, 6.4, 0.15), 'moteur', x, y + 11.6, 3);
  const cond = new THREE.Mesh(pipeGeo([[x + 3.2, y + 9, 3], [x + 6, y + 9, 3], [x + 6, 2, 3], [x + 6, 1, 14]], 0.5, 2), PLACEHOLDER);
  boxUV(cond.geometry); cond.userData.mat = 'galva'; cond.castShadow = true; g.add(cond);
  const eb = add(g, new THREE.TorusGeometry(1.4, 0.4, 10, 24), 'acier', x, y + 11.4, -4); eb.rotation.y = Math.PI / 2;   // anneau de levage (photo)
  add(g, cyl(0.45, 1.6, 12), 'acier', x, y + 9.6, -4);
  const np = add(g, new THREE.PlaneGeometry(3.6, 2.2), 'plaque', x - 3, y + 6.5, 8.05, true); np.rotation.x = -0.6;
  // arbre et poulie
  add(g, cylAx(1, 10, 'z', 16), 'acier', x, y, -14, false);
  add(g, cylAx(3.5, 2.5, 'z', 32), 'fonte', x, y, -15.5);
}

// =====================================================
// 10. GARDE-COURROIE (approx., vue 35290000)
// =====================================================
{
  const g = part(`garde${n}`, {
    titre: `Garde-courroie ${n}`, num: '—', plan: 'Repris du R-55 (vue 35290000)',
    mat: 'Tôle', poids: '', fidele: false,
    note: 'Jaune et sale comme sur le R-55 (photo de terrain). 47 1/2 po de long, 24 po de haut, grille ronde devant le volant.'
  }, [0, 0, -26]);
  const s = new THREE.Shape();
  s.moveTo(CX - 12.5, 0.5); s.lineTo(MX + 8, 0.5); s.lineTo(MX + 8, 14);
  s.quadraticCurveTo(MX + 8, 24, MX - 4.5, 24); s.lineTo(CX - 10, 24);
  s.quadraticCurveTo(CX - 12.5, 24, CX - 12.5, 21.5); s.closePath();
  s.holes.push(new THREE.Path().absarc(CX, 13, 8.8, 0, Math.PI * 2, true));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 2, curveSegments: 24 });
  add(g, geo, 'jaune', 0, 0, -22);   // tôle peinte jaune, sale (photo de terrain)
  // grille de métal déployé devant le volant, avec anneau
  const gr = add(g, new THREE.CircleGeometry(8.8, 48), 'grille', CX, 13, -22.05, true);
  const uv = gr.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3);
  gr.rotation.y = Math.PI;
  add(g, new THREE.TorusGeometry(8.8, 0.35, 8, 48), 'jaune', CX, 13, -22.1);
  // boulons du couvercle sur le pourtour
  for (const [bx, by] of [[-11.5, 2], [-11.5, 21], [8, 1.5], [27.5, 1.5], [34, 2], [34, 13], [8, 23.4], [23.5, 23.2]]) boulon(g, CX + bx, by, -22.4, 'z', -1, 0.42);
  // logo MRI peint
  const logo = add(g, new THREE.PlaneGeometry(18, 9), 'logo', CX + 17.5, 9.5, -22.4, true);
  logo.rotation.y = Math.PI; logo.castShadow = false;
  // courroies visibles par la grille
  for (const dz of [-1.5, 0, 1.5]) {
    const b = add(g, new THREE.TorusGeometry(8.95, 0.32, 6, 48), 'courroie', CX, 13, -14 + dz * 0.35, false);
    b.scale.set(1, 1, 0.6); b.visible = true;
  }
}

}

// =====================================================
// 11. RÉSERVOIR D'AIR + SUPPORT (MR000020-90)
// =====================================================
{
  const g = part('reservoir', {
    titre: 'Réservoir d\'air et support', num: '—', plan: 'Repris du R-55 (support MR000020-90)',
    mat: 'Support acier 44W 1/4 po', poids: '', fidele: false,
    note: 'Comme sur le R-55 : réservoir de 16 po de diamètre au bout arrière, relié au compresseur 1.'
  }, [-20, 0, 0]);
  const r = 8, x0 = XR + 3, x1 = XR + 12;
  add(g, cylAx(r, x1 - x0, 'x', 48), 'galva', (x0 + x1) / 2, 9.5, 0);
  const dome = add(g, new THREE.SphereGeometry(r, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), 'galva', x1, 9.5, 0);
  dome.rotation.z = -Math.PI / 2; dome.scale.set(1, 0.55, 1);
  // cordons de soudure circonférentiels
  for (const xx of [x0 + 0.3, x1 - 0.2]) { const t = add(g, new THREE.TorusGeometry(r + 0.05, 0.18, 6, 48), 'galva', xx, 9.5, 0); t.rotation.y = Math.PI / 2; }
  for (const x of [x0 + 1.5, x1 - 1.5]) {
    add(g, box(1.5, 2, 12, 0.15), 'rouge', x, 0.9, 0);
    const sad = extrudeXY([[-6, 0], [6, 0], [6, 2.2], [3, 2.2], [0, 1.6], [-3, 2.2], [-6, 2.2]], 1.0, [], 0.05);
    const sm = add(g, sad, 'rouge', x - 0.5, 1.6, 0); sm.rotation.y = Math.PI / 2;
  }
  // soupape de sûreté (laiton, anneau), purge au bas, manomètre
  add(g, cyl(0.7, 2.2, 16), 'laiton', x0 + 5, 9.5 + r + 1.0, 0);
  add(g, cyl(0.45, 1.6, 12), 'laiton', x0 + 5, 9.5 + r + 2.8, 0);
  add(g, new THREE.TorusGeometry(0.55, 0.12, 6, 16), 'laiton', x0 + 5, 9.5 + r + 3.9, 0);
  add(g, cyl(0.5, 2.0, 12), 'laiton', x0 + 4.5, 9.5 - r - 0.4, 2);
  add(g, box(1.6, 0.3, 0.3, 0.05), 'rougeVif', x0 + 5.1, 9.5 - r - 1.1, 2);
  // sortie d'air vers l'extérieur (vanne à bille 2 po)
  add(g, cylAx(1.25, 12, 'x', 20), 'galva', XR - 3, 11, 0, false);
  add(g, box(2.6, 2.6, 2.6, 0.4), 'laiton', XR - 7, 11, 0, false);
  for (const dx of [-1.6, 1.6]) add(g, hexGeo(2.6, 0.7, 'x'), 'laiton', XR - 7 + dx, 11, 0);
  add(g, box(0.5, 0.3, 5.5, 0.1), 'rougeVif', XR - 7, 12.8, 1.8, false);
  // tuyau compresseur -> réservoir
  tresse(g, [[UNITS[0].CX - 8.5, 19.5, COMP_Z], [UNITS[0].CX - 10.5, 22, 2], [x1 + 3, 19, 1], [x1 + 4.5, 12, 0]], 0.85);
}

// =====================================================
// 11b. LIGNE D'AIR : FILTRE PARKER, TUYAUTERIE GALVANISÉE, VANNE À ACTIONNEUR, BOYAUX TRESSÉS (photo de terrain)
// =====================================================
{
  const g = part('ligne', {
    titre: 'Ligne d\'air (filtre, vanne, boyaux)', num: '—', plan: 'Reprise du R-55 (photo de terrain 2026-09-15)',
    mat: 'Filtre Parker, tuyau fileté galvanisé, vanne à bille à actionneur, boyaux à tresse inox', poids: '', fidele: false,
    note: 'D\'après la photo de terrain : filtre Parker (tête jaune, cuve grise) fixé au châssis, tuyauterie filetée galvanisée avec té et coudes, vanne à bille à actionneur bleu, boyaux à tresse d\'acier inoxydable vers les deux blocs et le réservoir. Reprise du R-55, emplacements et cotes approximatifs.'
  }, [0, 0, 14]);
  const Y = 28.5, Z = 21.5, DX = -15;
  const g0 = g; const gl = new THREE.Group(); gl.position.x = DX; gl.userData.id = 'ligne'; g0.add(gl);
  // filtre : tête jaune, étiquette, cuve grise, purge, support boulonné à la poutre
  const fx = -38;
  add(gl, box(5.2, 3.6, 5.2, 0.4), 'jaune', fx, Y, Z);
  const et = add(gl, new THREE.PlaneGeometry(3.4, 0.85), 'parker', fx, Y + 0.6, Z - 2.63, true); et.rotation.y = Math.PI;
  add(gl, cyl(2.0, 1.0, 28), 'jaune', fx, Y - 2.2, Z);
  add(gl, cyl(1.85, 12, 28), 'cuve', fx, Y - 8.7, Z);
  add(gl, cyl(1.5, 1.2, 20), 'cuve', fx, Y - 15.2, Z);
  add(gl, cyl(0.35, 1.2, 10), 'laiton', fx, Y - 16.3, Z);
  add(gl, box(6, 6, 0.4, 0.08), 'rouge', fx, Y, Z + 3.0);
  for (const [dx, dy] of [[-2.3, 2.3], [2.3, 2.3], [-2.3, -2.3], [2.3, -2.3]]) boulon(gl, fx + dx, Y + dy, Z + 2.8, 'z', -1, 0.38);
  // tuyauterie galvanisée filetée : filtre → té → vanne → coude vers le bas
  const tuyau = (pts, r = 0.95) => { const m = add(gl, pipeGeo(pts, r, r * 1.6, 16), 'galva'); return m; };
  const raccord = (x, y, z, axis, r = 1.3, l = 2.2) => add(gl, cylAx(r, l, axis, 20), 'galva', x, y, z);
  tuyau([[fx + 2.6, Y, Z], [-29, Y, Z]]);
  raccord(fx + 3.2, Y, Z, 'x', 1.25, 1.4);                     // mamelon fileté
  add(gl, box(3.0, 2.8, 2.8, 0.3), 'galva', -28, Y, Z);         // té
  for (const xx of [-31, -25]) for (let k = 0; k < 4; k++) add(gl, cylAx(1.0, 0.12, 'x', 16), 'zinc', xx + (k - 1.5) * 0.3, Y, Z, false); // filets apparents
  tuyau([[-27, Y, Z], [-22.5, Y, Z]]);
  // vanne à bille et actionneur pneumatique bleu
  add(gl, cylAx(1.6, 3.6, 'x', 20), 'laiton', -21, Y, Z);
  for (const dx of [-2, 2]) add(gl, hexGeo(3.0, 0.8, 'x'), 'zinc', -21 + dx, Y, Z);
  add(gl, box(1.4, 1.6, 1.4, 0.2), 'zinc', -21, Y + 1.8, Z);
  add(gl, box(5.0, 3.0, 3.4, 0.35), 'actionneur', -21, Y + 4.0, Z);
  for (const dx of [-2.6, 2.6]) add(gl, box(0.4, 2.6, 3.0, 0.12), 'actionneur', -21 + dx, Y + 4.0, Z);
  add(gl, cyl(0.6, 0.8, 16), 'jaune', -21, Y + 5.9, Z);           // indicateur de position
  tuyau([[-19.4, Y, Z], [-15, Y, Z], [-14, Y - 4, Z - 1]], 0.95);
  // boyaux à tresse inox : vers le collecteur du bloc et, par le té, vers le réservoir
  tresse(gl, [[-14, Y - 4.5, Z - 1.2], [-12, Y - 10, Z - 6], [UNITS[0].CX - DX + 9, 20, COMP_Z + 6], [UNITS[0].CX - DX + 8.5, 19.8, COMP_Z + 1]], 0.9);
  tresse(gl, [[-28, Y - 1.6, Z], [-28, Y - 8, Z - 2], [-31, 16, 9], [-35, 12, 6.5]], 0.85);
  // deuxième boyau vers le collecteur du compresseur 2
  tresse(gl, [[-14, Y - 4.5, Z + 0.6], [-4, Y - 7, Z - 3], [UNITS[1].CX - DX - 9, 21, COMP_Z + 7], [UNITS[1].CX - DX - 8.5, 19.8, COMP_Z + 1]], 0.9);
  // câble du solénoïde de l'actionneur
  const cab = add(gl, pipeGeo([[-19.5, Y + 4, Z - 1.7], [-16, Y + 5, Z - 3], [-10, Y + 2, Z - 4], [-4, Y + 1, Z - 3]], 0.25, 2, 8), 'caoutchouc');
}

// =====================================================
// 12. BOÎTE ÉLECTRIQUE + ADMISSION D'AIR (Détail A)
// =====================================================
{
  const g = part('electrique', {
    titre: 'Boîte électrique', num: '1418N4SSM8', plan: 'FRAME/35290000.pdf (détail A)',
    mat: 'Boîtier NEMA 4 inox', poids: '', fidele: false,
    note: 'Numéro tiré du détail A. Dimensions approximatives (18 x 14 x 8 po), dans le compartiment avant.'
  }, [20, 0, 0]);
  const x = XC + 6.5;
  add(g, box(8, 18, 14, 0.3), 'inox', x, 31 + 9, 0);
  add(g, box(0.35, 16.6, 12.6, 0.12), 'inox', x - 4.15, 40, 0);                             // porte
  for (const y of [34, 46]) { add(g, box(0.8, 1.6, 0.9, 0.2), 'inox', x - 4.5, y, 5.8); add(g, box(0.35, 0.9, 1.8, 0.1), 'noir', x - 4.9, y, 5.8); } // loquets
  for (const y of [33.5, 46.5]) add(g, cyl(0.28, 2.2, 10), 'inox', x - 4.3, y, -6.5);       // charnières
  // presse-étoupes sous la boîte
  for (const z of [-3.5, 0, 3.5]) { add(g, hexGeo(1.4, 0.6, 'y'), 'laiton', x, 30.7, z); add(g, cyl(0.45, 1.4, 12), 'noir', x, 29.7, z); }
  add(g, box(0.5, 14.3, 12, 0.1), 'rouge', x + 1, 16.5 + 7.15, 0);
  for (const [dy, dz] of [[-6.5, -5.3], [-6.5, 5.3], [6.5, -5.3], [6.5, 5.3]]) boulon(g, x + 0.7, 23.65 + dy, dz, 'x', -1, 0.38);
}
{
  const g = part('admission', {
    titre: 'Admissions d\'air (x2)', num: 'Adapteur 45° 4546S, connecteur 8346-202', plan: 'Reprises du R-55 (35290000, détail A)',
    mat: '', poids: '', fidele: false,
    note: 'Un filtre d\'admission par compresseur, dans le compartiment avant sous la boîte électrique, comme le détail A du R-55. Boyaux annelés vers chaque bloc ajoutés pour la lecture du modèle.'
  }, [18, 0, -8]);
  const x = XC + 3.5;
  for (const { CX } of UNITS) {
    const z = CX < 0 ? 9.5 : -9.5;
    add(g, cyl(3.2, 9, 36), 'acier', x, 20, z);
    for (let i = 0; i < 8; i++) add(g, cyl(3.28, 0.3, 36), 'acier', x, 16.9 + i * 0.9, z, false);  // plis du boîtier
    for (const y of [16.2, 23.8]) add(g, cyl(3.5, 0.9, 32), 'zinc', x, y, z);
    add(g, cyl(1.0, 0.9, 16), 'zinc', x, 24.7, z);
    add(g, new THREE.CylinderGeometry(3.2, 1.6, 6, 32), 'acier', x, 12.5, z);
    add(g, cyl(1.8, 1.5, 24), 'zinc', x, 9, z);
    for (const y of [8.4, 9.6]) add(g, new THREE.TorusGeometry(1.85, 0.16, 6, 24).rotateX(Math.PI / 2), 'zinc', x, y, z);
    const path = CX < 0
      ? [[x, 8.3, z], [x - 3, 4, z + 2], [45, 27, 15], [10, 30.5, 15], [CX + 9, 26, COMP_Z + 5], [CX + 5, 22, COMP_Z + 2]]
      : [[x, 8.3, z], [x - 3, 4, z - 1], [44, 26, -4], [CX + 9, 26, COMP_Z + 5], [CX + 5, 22, COMP_Z + 2]];
    const hose = new THREE.Mesh(boyauGeo(path, 1.5, 0.75, 0.06), PLACEHOLDER);
    boxUV(hose.geometry); hose.userData.mat = 'boyau'; hose.castShadow = true; hose.userData.partId = 'admission'; g.add(hose);
  }
}

// =====================================================
// 13. ESSIEU + ROUES (3110110-ASS)
// =====================================================
const AXLE_Y = -15, WHEEL_R = 13.5;
// pneu : profil tourné + crampons
function pneuGeo(R, W) {
  const pts = [];
  const ri = R - 4.6, hw = W / 2;
  const prof = [[ri, -hw * 0.82], [ri + 0.6, -hw * 0.95], [R - 2.2, -hw], [R - 0.9, -hw * 0.92], [R - 0.15, -hw * 0.72], [R, -hw * 0.4], [R, hw * 0.4], [R - 0.15, hw * 0.72], [R - 0.9, hw * 0.92], [R - 2.2, hw], [ri + 0.6, hw * 0.95], [ri, hw * 0.82]];
  prof.forEach(([r, y]) => pts.push(new THREE.Vector2(r, y)));
  const g = new THREE.LatheGeometry(pts, 64);
  g.rotateX(Math.PI / 2); // axe du tour = z
  const lugs = [];
  const n = 30;
  for (let k = 0; k < n; k++) for (const side of [-1, 1]) {
    const a = (k + (side > 0 ? 0.5 : 0)) / n * Math.PI * 2;
    const l = new RoundedBoxGeometry(1.5, 0.7, hw * 0.78, 1, 0.2);
    l.rotateY(side * 0.45);
    l.translate(0, R - 0.05, side * hw * 0.42);
    l.rotateZ(a);
    lugs.push(l.toNonIndexed());
  }
  return mergeGeometries([g.toNonIndexed(), ...lugs]);
}
{
  const g = part('essieu', {
    titre: 'Essieu et roues', num: '—', plan: 'Repris du R-55 (3110110-ASS)',
    mat: 'Arbre, roues et moyeux', poids: '', fidele: false,
    note: 'Repris du R-55 (essieu 3110110-ASS, roues de 27 po estimées). Aucun plan d\'essieu dans le dossier R-110.'
  }, [0, -14, 0]);
  add(g, box(4, 4, 56.125, 0.25), 'rouge', 0, AXLE_Y, 0);
  for (const z of [-20, 20]) add(g, box(12, 0.75, 8, 0.12), 'rouge', 0, AXLE_Y + 2.4, z);
  for (const z of [-21, 21]) { add(g, box(3, 2.2, 3, 0.2), 'rouge', 0, AXLE_Y + 3.9, z); for (const dx of [-4.5, 4.5]) boulon(g, dx, AXLE_Y + 2.8, z, 'y', 1, 0.5); }
  const tire = pneuGeo(WHEEL_R, 8.5);
  for (const sz of [-1, 1]) {
    const z = sz * 33;
    add(g, tire, 'pneu.bas', 0, AXLE_Y, z);
    // jante en acier embouti : tambour, rebords, voile en retrait
    add(g, cylAx(9.0, 7.4, 'z', 48), 'rouge', 0, AXLE_Y, z);
    for (const e of [-3.7, 3.7]) add(g, new THREE.TorusGeometry(9.1, 0.35, 8, 48), 'rouge', 0, AXLE_Y, z + e);
    add(g, cylAx(7.0, 0.6, 'z', 40), 'rouge', 0, AXLE_Y, z + sz * 3.4);
    add(g, cylAx(2.2, 2.2, 'z', 24), 'zinc', 0, AXLE_Y, z + sz * 3.9);                    // moyeu / chapeau
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; add(g, hexGeo(0.9, 0.7, 'z'), 'acier', Math.cos(a) * 3.4, AXLE_Y + Math.sin(a) * 3.4, z + sz * 3.75); }
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.4; add(g, cylAx(0.65, 0.1, 'z', 16), 'creux', Math.cos(a) * 5.4, AXLE_Y + Math.sin(a) * 5.4, z + sz * 3.72, false); }
    add(g, cylAx(1.92 / 2, 12.5, 'z', 16), 'acier', 0, AXLE_Y, sz * 30.5, false);
  }
}
{
  const g = part('timon', {
    titre: 'Timon', num: '—', plan: 'Repris du R-55 (vue iso Forcetech)',
    mat: 'Tube carré (approx.)', poids: '', fidele: false,
    note: 'Repris du R-55 (vue isométrique Forcetech). Longueur et angle approximatifs.'
  }, [16, 0, 0]);
  const a = new THREE.Vector3(XF - 2, -6, 0), b = new THREE.Vector3(XF + 44, -10, 0);
  const len = a.distanceTo(b);
  const bar = add(g, box(len, 4, 4, 0.3), 'rouge', (a.x + b.x) / 2, (a.y + b.y) / 2, 0);
  bar.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  const eye = add(g, new THREE.TorusGeometry(2.6, 0.9, 14, 36), 'acier', b.x + 3, b.y, 0, false); eye.rotation.x = Math.PI / 2;
  add(g, box(3, 3.2, 3.2, 0.2), 'acier', b.x + 0.2, b.y, 0);
  for (const z of [-6, 6]) { const br = add(g, box(16, 2, 1, 0.15), 'rouge', XF + 6, -7, z * 0.6); br.rotation.y = z > 0 ? -0.35 : 0.35; }
}

// ---------- Choix des variantes salies selon la hauteur réelle ----------
// bas : sous le dessus du frame (boue épaisse) ; mi : jusqu'à 30 po ; haut : au-dessus.
root.updateMatrixWorld(true);
{
  const b = new THREE.Box3(), c = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isMesh) return;
    let key = o.userData.mat;
    const [fam, tier] = key.split('.');
    if (FAM[fam] && !tier) {
      b.setFromObject(o).getCenter(c);
      key = `${fam}.${c.y < -3 ? 'bas' : c.y < 30 ? 'mi' : 'haut'}`;
    }
    o.material = M(key);
  });
}

// ---------- Sol de galerie (décor de la page, pas exporté) ----------
{
  const t = setUse({ base: 0x4a4844, fade: 0, wear: 0, rust: 0.03, oil: 0.35, dust: 0, mud: 0.9, crust: 0, streaks: 0, rough: 0.8, seed: 5, N: 1024 });
  const g = new THREE.CircleGeometry(520, 64);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 14);
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ ...t }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND_Y;
  ground.receiveShadow = true;
  scene.add(ground);
}

// ---------- Cotes hors-tout ----------
const dims = new THREE.Group();
dims.visible = false;
scene.add(dims);
function label(text) {
  const cv = document.createElement('canvas'); const ctx = cv.getContext('2d');
  ctx.font = '600 44px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36; cv.width = w; cv.height = 68;
  ctx.font = '600 44px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.strokeStyle = '#1a4d8f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(2, 2, w - 4, 64, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1a4d8f'; ctx.textBaseline = 'middle'; ctx.fillText(text, 18, 36);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false }));
  sp.scale.set(w / 68 * 6, 6, 1); sp.renderOrder = 10;
  return sp;
}
function dimLine(a, b, text, off) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), O = new THREE.Vector3(...off);
  const pts = [A, A.clone().add(O), A.clone().add(O), B.clone().add(O), B.clone().add(O), B];
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x8fb4ff, depthTest: false }));
  l.renderOrder = 9; dims.add(l);
  const s = label(text); s.position.copy(A.clone().add(B).multiplyScalar(0.5).add(O).add(O.clone().normalize().multiplyScalar(3.5)));
  dims.add(s);
}
dimLine([XR - 9.5, GROUND_Y + 0.2, ZS + 6], [XF + 9.5, GROUND_Y + 0.2, ZS + 6], `≈ ${Math.round(XF - XR + 19)} po (estimé)`, [0, 0, 14]);
dimLine([XR - 4, GROUND_Y + 0.2, -ZS], [XR - 4, GROUND_Y + 0.2, ZS], '55 1/4 po (toit)', [-16, 0, 0]);
dimLine([XF + 4, -SKID_H, -ZF - 2], [XF + 4, H + 0.3, -ZF - 2], '≈ 67 po (estimé)', [14, 0, 0]);

// ---------- Interface ----------
const list = document.getElementById('parts');
const info = document.getElementById('info');
let selected = null;
PARTS.forEach(g => {
  g.userData.base = g.position.clone();
  const d = g.userData;
  const li = document.createElement('li');
  li.innerHTML = `<label><input type="checkbox" checked><span class="dot ${d.fidele ? 'ok' : 'approx'}"></span><span class="t">${d.titre}</span></label><span class="n">${d.num}</span>`;
  li.querySelector('input').addEventListener('change', e => { g.visible = e.target.checked; });
  li.addEventListener('click', e => { if (e.target.tagName !== 'INPUT') select(d.id, true); });
  li.dataset.id = d.id;
  list.appendChild(li);
});
// surbrillance : matériau cloné le temps de la sélection (les matériaux partagés restent intacts pour l'export)
const origMat = new Map();
function setHighlight(g, on) {
  g.traverse(o => {
    if (!o.isMesh) return;
    if (on) { origMat.set(o, o.material); const m = o.material.clone(); if (m.emissive) { m.emissive.setHex(0x3a6fd8); m.emissiveIntensity = 0.4; } o.material = m; }
    else if (origMat.has(o)) { o.material.dispose(); o.material = origMat.get(o); origMat.delete(o); }
  });
}
function select(id, focus) {
  if (selected) setHighlight(partById[selected], false);
  document.querySelectorAll('#parts li').forEach(li => li.classList.toggle('sel', li.dataset.id === id));
  selected = id;
  if (!id) { info.hidden = true; return; }
  const g = partById[id]; setHighlight(g, true);
  const d = g.userData;
  info.hidden = false;
  info.innerHTML = `<button class="x" aria-label="Fermer">×</button>
    <div class="badge ${d.fidele ? 'ok' : 'approx'}">${d.fidele ? 'D\'après les plans' : 'Forme simplifiée'}</div>
    <h3>${d.titre}</h3>
    <dl><dt>N° de pièce</dt><dd>${d.num}</dd>
    ${d.mat ? `<dt>Matériel</dt><dd>${d.mat}</dd>` : ''}
    ${d.poids ? `<dt>Poids</dt><dd>${d.poids}</dd>` : ''}
    <dt>Plan source</dt><dd class="mono">${d.plan}</dd></dl>
    <p>${d.note}</p>`;
  info.querySelector('.x').onclick = () => select(null);
  if (focus) {
    const b = new THREE.Box3().setFromObject(g); const c = b.getCenter(new THREE.Vector3());
    tweenTo(c, camera.position.clone().sub(controls.target).add(c));
  }
}
const ray = new THREE.Raycaster(); const mouse = new THREE.Vector2();
let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(root.children, true).find(h => h.object.isMesh && isVisible(h.object));
  select(hit ? findPart(hit.object) : null, false);
});
const isVisible = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
const findPart = o => { while (o) { if (PARTS.includes(o)) return o.name; o = o.parent; } return null; };

const slider = document.getElementById('explode');
let explodeT = 0;
slider.addEventListener('input', () => { explodeT = +slider.value; applyExplode(); });
function applyExplode() {
  PARTS.forEach(g => {
    g.position.copy(g.userData.base).addScaledVector(g.userData.explode, explodeT);
    if (g.name === 'jacks') g.children.forEach(j => { j.position.x = (j.userData.baseX ??= j.position.x) + j.userData.explodeDir * 14 * explodeT; });
  });
}

const toggles = { toit: ['toit'], roues: ['essieu', 'timon'] };
const CAGE = ['structure', 'toit', 'poutres', 'garde1', 'garde2'];
document.querySelectorAll('[data-toggle]').forEach(btn => {
  btn.addEventListener('click', () => {
    const k = btn.dataset.toggle; const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', on);
    if (k === 'cotes') dims.visible = on;
    else if (k === 'transparent') PARTS.filter(g => CAGE.includes(g.name)).forEach(g => g.traverse(o => {
      if (!o.isMesh) return;
      if (on) { o.userData.opaque = o.material; const m = o.material.clone(); m.transparent = true; m.opacity = 0.18; m.depthWrite = false; o.material = m; }
      else if (o.userData.opaque) { o.material.dispose(); o.material = o.userData.opaque; delete o.userData.opaque; }
    }));
    else toggles[k].forEach(id => {
      partById[id].visible = on;
      const li = document.querySelector(`#parts li[data-id="${id}"] input`); if (li) li.checked = on;
    });
  });
});

const VIEWS = {
  iso: [[215, 115, 235], [0, 10, 0]],
  cote: [[0, 14, -350], [0, 14, 0]],
  avant: [[330, 16, 0], [0, 14, 0]],
  dessus: [[0, 390, 0.1], [0, 0, 0]],
  operateur: [[-150, 45, -150], [-30, 16, -10]],
  detail: [[-20, 30, -120], [-15, 18, -22]],
  roue: [[40, -5, 110], [0, -12, 30]],
  photo: [[-5, 85, 150], [-15, 12, 2]],
};
let tween = null;
function tweenTo(target, pos, ms = 700) {
  tween = { t0: performance.now(), ms, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: pos, toT: target };
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
  const [p, t] = VIEWS[b.dataset.view]; tweenTo(new THREE.Vector3(...t), new THREE.Vector3(...p));
}));

// ---------- Export GLB (mètres, Y en haut, origine au sol, comme le R-55) ----------
async function exportGLB() {
  const t = explodeT; explodeT = 0; applyExplode();
  if (selected) select(null);
  const vis = PARTS.map(g => g.visible); PARTS.forEach(g => (g.visible = true));
  root.scale.setScalar(0.0254); root.position.set(0, -GROUND_Y * 0.0254, 0);
  root.updateMatrixWorld(true);
  // textures opaques en JPEG (fichier plus léger pour Unreal) ; PNG seulement là où il y a de la transparence
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material, alpha = m.transparent || m.alphaTest > 0;
    for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) m[k].userData.mimeType = alpha && k === 'map' ? 'image/png' : 'image/jpeg';
  });
  const glb = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true, maxTextureSize: 1024 });
  root.scale.setScalar(1); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
  PARTS.forEach((g, i) => (g.visible = vis[i]));
  explodeT = t; applyExplode();
  return glb;
}
document.getElementById('glb')?.addEventListener('click', async e => {
  e.target.disabled = true; e.target.textContent = 'Export…';
  const glb = await exportGLB();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
  a.download = 'SM_Compresseur_R110_Unreal.glb'; a.click();
  e.target.disabled = false; e.target.textContent = 'GLB (jeu / Unreal)';
});

controls.target.set(...VIEWS.iso[1]);
camera.position.set(...VIEWS.iso[0]);
function resize() {
  const w = app.clientWidth, h = app.clientHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
renderer.setAnimationLoop(now => {
  if (tween) {
    const k = Math.min(1, (now - tween.t0) / tween.ms), e = ease(k);
    camera.position.lerpVectors(tween.fromP, tween.toP, e);
    controls.target.lerpVectors(tween.fromT, tween.toT, e);
    if (k >= 1) tween = null;
  }
  controls.update();
  renderer.render(scene, camera);
});
window.__scene = { scene, root, camera, controls, select, VIEWS, tweenTo, renderer, exportGLB, PARTS };
