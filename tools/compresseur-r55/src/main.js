// Compresseur simple R-55 (MRI) : modèle 3D bâti à partir des plans, rendu « chantier » ultraréaliste.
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

// Variante « machine neuve et un peu sale » (adresse ?neuve, GLB du catalogue pieces-3d) : peinture intacte, ni éclats
// ni rouille, voile de poussière, un peu de boue en bas, huile discrète. Sans ?neuve : rendu chantier usé d'origine.
const NEUVE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('neuve');
const neuf = (o) => (!NEUVE ? o : { ...o, fade: (o.fade ?? 0.4) * 0.08, wear: (o.wear ?? 0.4) * 0.06, rust: (o.rust ?? 0.3) * 0.04,
  oil: (o.oil ?? 0.2) * 0.3, dust: (o.dust ?? 0.3) * 0.45, mud: (o.mud ?? 0.2) * 0.35, crust: (o.crust ?? 0) * 0.15, streaks: (o.streaks ?? 0.4) * 0.3 });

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
Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 700 });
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
root.name = 'SM_Compresseur_R55';
scene.add(root);

// ---------- Matériaux usés ----------
// Familles de peinture/métal ; chaque famille a des variantes selon la hauteur (bas = boue épaisse).
const TILE = 36; // une tuile de texture = 36 po (0,9 m)
const TIERS = {
  dessus: { dust: 0.85, mud: 0.18, crust: 0.05, streaks: 0.1 },
  haut: { dust: 0.35, mud: 0.1, crust: 0, streaks: 0.55 },
  mi: { dust: 0.3, mud: 0.45, crust: 0, streaks: 0.45 },
  bas: { dust: 0.25, mud: 0.8, crust: 0.45, streaks: 0.2 },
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
  moteur: { base: 0x46524c, fade: 0.35, wear: 0.45, rust: 0.6, oil: 0.45, dust: 0.65, mud: 0.2, streaks: 0.6, rough: 0.6, seed: 73, N: 512 },
  blocRouge: { base: 0x9a1d1a, fade: 0.35, wear: 0.5, rust: 0.4, oil: 0.85, dust: 0.35, mud: 0.15, streaks: 0.5, rough: 0.5, seed: 79, N: 512 },
  cuve: { base: 0x6d7175, fade: 0.2, wear: 0.3, rust: 0.25, oil: 0.3, dust: 0.5, mud: 0.15, rough: 0.5, seed: 87, N: 256 },
  bleu: { base: 0x27435c, fade: 0.35, wear: 0.35, rust: 0.25, oil: 0.6, dust: 0.45, mud: 0.15, rough: 0.5, seed: 71, N: 512 },
  fonte: { base: 0x26282a, fade: 0.15, wear: 0.3, rust: 0.3, oil: 0.9, dust: 0.35, mud: 0.1, rough: 0.5, seed: 83, N: 512 },
  inox: { base: 0x9a9ea1, metal: true, wear: 0.15, rust: 0.12, oil: 0.25, dust: 0.25, mud: 0.2, streaks: 0.6, rough: 0.38, seed: 97, N: 512 },
  galva: { base: 0x5f6467, metal: true, wear: 0.2, rust: 0.35, oil: 0.35, dust: 0.25, mud: 0.2, rough: 0.5, seed: 101, N: 512 },
  laiton: { base: 0x9c7a3a, metal: true, wear: 0.2, rust: 0.05, oil: 0.25, dust: 0.3, mud: 0.05, rough: 0.36, seed: 103, N: 256 },
  caoutchouc: { base: 0x161616, rubber: true, oil: 0.3, dust: 0.45, mud: 0.25, seed: 107, N: 512 },
  boyau: { base: 0x1b1b1a, rubber: true, oil: 0.2, dust: 0.55, mud: 0.4, seed: 109, N: 512 },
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
    const s = SETS[key] ??= setUse(neuf({ ...FAM[fam], ...t, N: fam === 'rouge' ? 1024 : 512, seed: FAM[fam].seed + (tier ? tier.length * 13 : 0) }));
    m = new THREE.MeshStandardMaterial({ name: `M_${fam}_${tier || 'haut'}`, ...s });
  } else if (SINGLE[key]) {
    const s = SETS[key] ??= setUse(neuf(SINGLE[key]));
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
  ['COMPRESSEUR R-55', 'ASSEMBLAGE 35290000', 'POIDS : 7301 LB', 'N° SÉRIE : ________'].forEach((t, i) => x.fillText(t, 22, 98 + i * 38));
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

// Capot de ventilateur du moteur (axe z) : bord arrondi, grille ronde à anneaux et rayons devant le vide sombre.
function capotVentilateur(g, x, y, z0, L, R, mat) {
  const c = 1.1, ro = R * 0.76, prof = [[R + 0.12, 0], [R, 0.6], [R, L - c]];
  for (let i = 1; i <= 5; i++) { const a = i / 5 * Math.PI / 2; prof.push([R - c + Math.cos(a) * c, L - c + Math.sin(a) * c]); }
  prof.push([ro + 0.25, L], [ro, L - 0.25], [ro, L - 0.9]);
  add(g, new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), 56).rotateX(Math.PI / 2), mat, x, y, z0);
  add(g, new THREE.CircleGeometry(ro, 40), 'creux', x, y, z0 + L - 0.88);
  for (let k = 1; k <= 6; k++) add(g, new THREE.TorusGeometry(ro * k / 6.6, 0.15, 6, 40), mat, x, y, z0 + L - 0.32);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, l = ro - 0.9; add(g, box(l, 0.28, 0.24, 0.06), mat, x + Math.cos(a) * (0.9 + l / 2), y + Math.sin(a) * (0.9 + l / 2), z0 + L - 0.42).rotation.z = a; }
  add(g, cylAx(1.05, 0.35, 'z', 24), mat, x, y, z0 + L - 0.36);
}
// Berceau de réservoir (axe x) : semelle, plaque découpée au rayon de la virole, goussets.
function berceau(g, x, y0, cy, cz, r, w) {
  const s = new THREE.Shape(), a = Math.asin(w / 2 / r);
  s.moveTo(-w / 2, y0 + 0.4); s.lineTo(w / 2, y0 + 0.4); s.lineTo(w / 2, cy - r * Math.cos(a));
  s.absarc(0, cy, r + 0.02, -Math.PI / 2 + a, -Math.PI / 2 - a, true); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 24 });
  geo.translate(0, 0, -0.25); geo.rotateY(Math.PI / 2);
  add(g, geo, 'rouge', x, 0, cz);
  add(g, box(3.6, 0.45, w + 1, 0.08), 'rouge', x, y0 + 0.22, cz);
  for (const dz of [-w / 2 + 0.4, w / 2 - 0.4]) { const h = cy - r * Math.cos(a) - y0 - 0.9; add(g, box(2.6, h, 0.4, 0.08), 'rouge', x, y0 + 0.4 + h / 2, cz + dz); }
}

// ---------- Cotes principales (plans 35290100, 35283110, 351233100) ----------
const XR = -47.5;      // bout arrière (côté réservoir et cadrans)
const XF = 47.4;       // bout avant (compartiment avant, 94 7/8 po)
const XC = 30.9;       // début du chanfrein / compartiment avant (78 3/8 po)
const ZS = 28.375;     // demi-largeur structure (56 3/4 po)
const ZF = 19;         // demi-largeur du bout avant chanfreiné
const H = 54.125;      // hauteur de la structure au-dessus du frame (54 1/8 po)
const SKID_H = 9;      // hauteur du frame aux bouts
const PLAN = [[XR, -ZS], [XC, -ZS], [XF, -ZF], [XF, ZF], [XC, ZS], [XR, ZS]];
const PLAN_SKID = [[XR, -27.5], [XC + 1, -27.5], [XF, -18.5], [XF, 18.5], [XC + 1, 27.5], [XR, 27.5]];

// =====================================================
// 1. FRAME R-55 (351233100)
// =====================================================
{
  const g = part('frame', {
    titre: 'Frame R-55 (base)', num: '351233100', plan: 'FRAME/351233100.pdf',
    mat: 'Acier 44W, plaques 1/4 à 1 po', poids: '2314,9 lb', fidele: true,
    note: 'Base soudée de 94 7/8 po. Le ventre descend vers le centre (vue de côté du plan 35290000).'
  }, [0, -18, 0]);
  // ceinture du frame (plaque 1/2 po en bordure, creuse au centre)
  const skid = new THREE.Shape(PLAN_SKID.map(p => new THREE.Vector2(p[0], p[1])));
  skid.holes.push(new THREE.Path(PLAN_SKID.map(([x, z]) => new THREE.Vector2(x + (x === XR ? 0.5 : x === XF ? -0.5 : 0), z * 0.982))));
  const sg = new THREE.ExtrudeGeometry(skid, { depth: SKID_H, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1 });
  sg.rotateX(Math.PI / 2); sg.translate(0, -0.12, 0);
  add(g, sg, 'rouge', 0, 0, 0);
  // ventre en V (fond)
  const belly = extrudeXY([[XR + 1, -SKID_H], [-6, -12.5], [6, -12.5], [XF - 1, -SKID_H]], 38, [], 0.15);
  add(g, belly, 'rouge', 0, 0, -19);
  // pontage en tôle larmée
  add(g, plateXZ(PLAN_SKID.map(([x, z]) => [x + (x === XR ? 0.6 : x === XF ? -0.6 : 0), z * 0.98]), 0.375), 'tole.bas', 0, 0.38, 0);
  // traverses visibles sous le pontage
  for (const x of [-30, -10, 10, 25]) add(g, box(3, SKID_H - 1, 52, 0.1), 'rouge', x, -SKID_H / 2 - 0.4, 0);
  // oreilles avec trou aux bouts
  const tab = extrudeXY([[0, 0], [6, 0], [6, 3], [0, 3]], 1, [roundedRectPath(3.6, 0.8, 1.4, 1.4, 0.7)], 0.1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, tab, 'rouge', sx < 0 ? XR - 6 : XF, -6, sz * (sx < 0 ? 22 : 17.4) - 0.5);  // bout avant plus étroit (chanfrein)
  // cordons de soudure du pontage
  for (const z of [-27.3, 27.3]) soudure(g, [XR, 0.05, z], [XC, 0.05, z], 0.2);
  // trous de vidange du pontage
  for (const x of [-38, -5, 20]) for (const z of [-24, 24]) add(g, cyl(0.9, 0.5, 16), 'creux', x, 0.42, z, false);
}

// =====================================================
// 2. STRUCTURE (35283110)
// =====================================================
{
  const g = part('structure', {
    titre: 'Structure', num: '35283110', plan: 'FRAME/35283110.pdf',
    mat: 'Acier 44W', poids: '3160,3 lb', fidele: true,
    note: 'Cage soudée : 95 x 56 3/4 po, 54 1/8 po de haut. Bout avant chanfreiné (compartiment de 18 po).'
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
    // tablette pliée : coins coupés au droit des poteaux, rebord de 1 1/4 po rabattu sur les chanfreins et le bout
    const zb = (x) => ZS - 0.35 - (x - XC) * (ZS - ZF) / (XF - XC), xa = XC + 3.2, xb = XF - 3.2, xf = XF - 0.9;
    const demi = [[XC + 0.4, ZS - 2.6], [XC + 1.7, ZS - 2.6], [xa, zb(xa)], [xb, zb(xb)], [xb, ZF - 2.6], [xf, ZF - 2.6]];
    add(g, plateXZ([...demi, ...demi.map(([x, z]) => [x, -z]).reverse()], 0.25), 'rouge', 0, y, 0);
    for (const sz of [-1, 1]) rail(xa, sz * zb(xa), xb, sz * zb(xb), 1.25, y - 0.62, 0.25);
    rail(xf, -ZF + 2.8, xf, ZF - 2.8, 1.25, y - 0.62, 0.25);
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
  // plaque signalétique rivetée sur la face de la lisse de côté (elle dépassait du montant, ses rivets flottaient)
  const px = -39, py = 27.75, pz = ZS - 0.98;
  add(g, box(5.7, 2.75, 0.06, 0.02), 'inox', px, py, pz);
  const pl = add(g, new THREE.PlaneGeometry(5.6, 2.65), 'plaque', px, py, pz + 0.036, true);
  for (const dx of [-2.6, 2.6]) for (const dy of [-1.15, 1.15]) add(g, new THREE.SphereGeometry(0.11, 8, 6), 'acier', px + dx, py + dy, pz + 0.04);
  pl.castShadow = false;
}

// =====================================================
// 3. POUTRES (35283130 x2, 35283131)
// =====================================================
{
  const g = part('poutres', {
    titre: 'Poutres (beams)', num: '35283130 (x2) et 35283131', plan: 'FRAME/35283130.pdf',
    mat: 'Acier 44W', poids: '56 lb ch.', fidele: true,
    note: '77 3/8 po de long, 6 1/2 po de haut. Les deux poutres de côté sont à 24 1/2 po ; la 35283131 supporte le joint du toit.'
  }, [0, 6, 0]);
  const L = 77.375, x0 = XR + 1.5 + L / 2;
  for (const z of [-ZS + 2, ZS - 2]) add(g, box(L, 6.5, 2, 0.2), 'rouge', x0, 24.5 + 3.25, z);
  add(g, box(L, 6.5, 2, 0.2), 'rouge', x0, H - 3.25 - 4, 0);
}

// =====================================================
// 4. TOIT (35283132 x4 + boulons 60030601)
// =====================================================
{
  const g = part('toit', {
    titre: 'Plaques de toit', num: '35283132 (x4) + 16 boulons 60030601', plan: 'FRAME/35283132.pdf',
    mat: 'Acier 44W 1/8 po', poids: '39,7 lb ch.', fidele: true,
    note: 'Quatre plaques de 39 11/16 x 28 1/4 po boulonnées sur la structure, plus les pièces du chanfrein avant.'
  }, [0, 30, 0]);
  const pw = 39.6875, pd = 28.25, y = H + 0.25;
  for (const sx of [0, 1]) for (const sz of [-1, 1]) {
    const x = XR + pw / 2 + sx * (pw + 0.05) - 0.2;
    const pl = add(g, box(pw - 0.15, 0.125, pd - 0.15, 0.06), 'rouge.dessus', x, y, sz * pd / 2);
    // légère ondulation de la tôle (bosses)
    pl.rotation.z = (sx - 0.5) * 0.002; pl.rotation.x = sz * 0.0015;
  }
  const xs = XR + 2 * pw;
  const zx = ZS - (xs - XC) / (XF - XC) * (ZS - ZF);
  add(g, plateXZ([[xs, -zx], [XF, -ZF], [XF, ZF], [xs, zx]], 0.125), 'rouge.dessus', 0, y + 0.0625, 0);
  for (let i = 0; i < 4; i++) for (const z of [-ZS + 1.5, -0.8, 0.8, ZS - 1.5])
    if (Math.abs(z) > 1 || i % 2 === 0) boulon(g, XR + 6 + i * 22, y + 0.06, z, 'y', 1, 0.5, 'acier.dessus');
}

// =====================================================
// 5. ANNEAUX DE LEVAGE (0106037 x4)
// =====================================================
{
  const g = part('anneaux', {
    titre: 'Anneaux de levage 3/8', num: '0106037 (x4)', plan: 'FRAME/35283110.pdf (item 20)',
    mat: 'Acier 44W', poids: '', fidele: true, note: 'Aux quatre coins du haut. Points de levage du compresseur.'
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
    titre: 'Jacks assemblés', num: '35060501 (x4)', plan: 'PLATE JACK/35060501.pdf',
    mat: 'Jack 3112815, plaque 3112650, cornière 35060502', poids: '189,3 lb ch.', fidele: true,
    note: 'Un jack à chaque coin, fixé sur la structure par une plaque boulonnée. Manivelle sur le dessus.'
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const jg = new THREE.Group();
    const x = sx < 0 ? XR - 2.6 : XF + 2.6, z = sz * (sx < 0 ? 18 : 13);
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
    titre: 'Boîte à cadrans', num: '3110010', plan: 'BOITE CADRAN/3110010.pdf',
    mat: 'Acier 44W 1/4 po (35280801 à 35280803)', poids: '53,2 lb', fidele: true,
    note: 'Boîte de 19 x 18 1/2 x 8 po en haut du bout arrière, avec 4 manomètres (vue 35290000).'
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

// =====================================================
// 8. SUPPORT + COMPRESSEUR (approx.)
// =====================================================
const COMP_X = -20, COMP_Z = 2;
{
  const g = part('support', {
    titre: 'Support compresseur', num: '352100300', plan: 'FRAME/SUPPORT COMPRESSEUR PROT/352100300.pdf',
    mat: 'Acier 44W + barres rondes 352100301', poids: '24,0 lb', fidele: true,
    note: 'Base de 17 1/8 x 10 3/4 po soudée sur le frame, sous le compresseur.'
  }, [0, -6, 0]);
  add(g, box(17.125, 2.25, 10.75, 0.15), 'rouge', COMP_X, 1.6, COMP_Z);
  for (const dx of [-7, 7]) for (const dz of [-4, 4]) boulon(g, COMP_X + dx, 2.75, COMP_Z + dz, 'y', 1, 0.55);
}
{
  const g = part('compresseur', {
    titre: 'Compresseur (bloc)', num: '—', plan: 'FRAME/35290000.pdf (vue générale)',
    mat: 'Fonte', poids: '', fidele: false,
    note: 'Le bloc n\'a pas de plan dans le dossier R-55. Position et volume pris sur la vue générale 35290000 ; aspect d\'après la photo de terrain (bloc rouge huileux, cylindres à ailettes serrées).'
  }, [0, 22, 0]);
  // carter
  add(g, new RoundedBoxGeometry(15, 11, 13, 3, 1.5), 'blocRouge', COMP_X, 2.75 + 5.5, COMP_Z);
  add(g, cylAx(1.1, 0.4, 'z', 24), 'chrome', COMP_X + 4, 5.5, COMP_Z + 6.6, false);          // voyant d'huile
  add(g, new THREE.CircleGeometry(0.9, 24), 'verre', COMP_X + 4, 5.5, COMP_Z + 6.82, true);
  add(g, hexGeo(1.0, 0.6, 'z'), 'acier', COMP_X - 4, 3.6, COMP_Z + 6.7);                     // bouchon de vidange
  add(g, cyl(0.7, 2.2, 16), 'noir', COMP_X + 5, 15, COMP_Z + 4);                             // reniflard
  for (const a of [-0.75, 0, 0.75]) {
    const cg = new THREE.Group();
    cg.position.set(COMP_X, 12, COMP_Z);
    cg.rotation.z = a;
    cg.userData.id = 'compresseur';
    g.add(cg);
    add(cg, cyl(3, 9, 28), 'blocRouge', 0, 6, 0);
    for (let i = 0; i < 15; i++) add(cg, new RoundedBoxGeometry(8.2, 0.24, 8.2, 1, 0.1), 'blocRouge', 0, 2.2 + i * 0.58, 0, false);   // ailettes carrées serrées (photo)
    add(cg, new RoundedBoxGeometry(7.6, 2.4, 7.6, 2, 0.6), 'blocRouge', 0, 11.6, 0);
    for (let i = 0; i < 4; i++) add(cg, new RoundedBoxGeometry(7.9, 0.2, 7.9, 1, 0.08), 'blocRouge', 0, 13.0 + i * 0.4, 0, false); // ailettes de culasse
    for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2 + Math.PI / 4; boulon(cg, Math.cos(an) * 3.1, 12.8, Math.sin(an) * 3.1, 'y', 1, 0.45, 'acier'); }
  }
  // collecteur de refoulement
  const man = new THREE.Mesh(pipeGeo([[COMP_X - 8.5, 19.5, COMP_Z], [COMP_X, 23.4, COMP_Z], [COMP_X + 8.5, 19.5, COMP_Z]], 0.9, 3), PLACEHOLDER);
  boxUV(man.geometry); man.userData.mat = 'galva'; man.castShadow = true; g.add(man);
  // volant (derrière le garde)
  const fw = add(g, cylAx(9, 2, 'z', 48), 'fonte', COMP_X, 13, -14);
  for (let k = 0; k < 6; k++) { const s = add(g, box(1.2, 15, 0.6, 0.1), 'fonte', COMP_X, 13, -15.2); s.rotation.z = k * Math.PI / 6; }
  add(g, cylAx(1.2, 10, 'z', 16), 'acier', COMP_X, 13, -9, false);
  g.traverse(o => { if (o.isMesh) o.userData.partId = 'compresseur'; });
}

// =====================================================
// 9. MOTEUR ÉLECTRIQUE (approx.)
// =====================================================
{
  const g = part('moteur', {
    titre: 'Moteur électrique', num: '—', plan: 'FRAME/35290000.pdf (vue générale)',
    mat: 'Moteur TEFC à ailettes, gris-vert', poids: '', fidele: false,
    note: 'Aspect d\'après la photo de terrain (carcasse gris-vert à ailettes profondes, rouillée et poussiéreuse, anneau de levage). Entraîne le compresseur par courroies sous le garde. Position déduite du bout arrondi du garde-courroie.'
  }, [0, 0, 22]);
  const x = 9.5, y = 10;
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
  capotVentilateur(g, x, y, 10.7, 5.6, 7.8, 'moteur');
  // pattes, boîte à bornes, anneau de levage, plaque
  for (const z of [-7, 7]) add(g, box(14, 1.6, 3, 0.2), 'moteur', x, 2.0, z);
  add(g, box(14, 1.5, 18, 0.2), 'acier', x, 0.75, 0);
  for (const dx of [-5.5, 5.5]) for (const z of [-7, 7]) boulon(g, x + dx, 2.8, z, 'y', 1, 0.5);
  add(g, box(6, 5, 7, 0.4), 'moteur', x, y + 9, 3);
  add(g, box(5.4, 0.4, 6.4, 0.15), 'moteur', x, y + 11.6, 3);
  // câble d'alimentation : de la boîte à bornes au pontage, puis au presse-étoupe de la boîte électrique
  add(g, hexGeo(1.5, 0.8, 'x'), 'laiton', x + 3.3, y + 9, 1.2);
  add(g, pipeGeo([[x + 3.2, y + 9, 1.2], [21.6, y + 9, 1.2], [21.6, 0.95, 1.2], [29, 0.95, -7], [XC + 6.5, 0.95, -7], [XC + 6.5, 31, -7], [XC + 6.5, 33, -3.5], [XC + 6.5, 35.2, -3.5]], 0.5, 2.6, 12), 'caoutchouc');
  const eb = add(g, new THREE.TorusGeometry(1.4, 0.4, 10, 24), 'acier', x, y + 11.4, -4); eb.rotation.y = Math.PI / 2;   // anneau de levage (photo)
  add(g, cyl(0.45, 1.6, 12), 'acier', x, y + 9.6, -4);
  const np = add(g, new THREE.PlaneGeometry(3.6, 2.2), 'plaque', x - 3, y + 6.5, 8.05, true); np.rotation.x = -0.6;
  // arbre et poulie
  add(g, cylAx(1, 10, 'z', 16), 'acier', x, y, -14, false);
  add(g, cylAx(3.5, 2.2, 'z', 40), 'fonte', x, y, -14);
  // courroies : brins tangents au volant (Ø 18 po) et à la poulie (Ø 7 po), même plan
  const R1 = 9.1, R2 = 3.6, dx = x - COMP_X, dy = y - 13, D = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx), f = Math.acos((R1 - R2) / D);
  for (const dz of [-0.6, 0, 0.6]) {
    for (const s of [-1, 1]) {
      const c = Math.cos(a0 + s * f), n = Math.sin(a0 + s * f), xa = COMP_X + R1 * c, ya = 13 + R1 * n, xb = x + R2 * c, yb = y + R2 * n;
      add(g, box(Math.hypot(xb - xa, yb - ya), 0.42, 0.42, 0.08), 'courroie', (xa + xb) / 2, (ya + yb) / 2, -14 + dz).rotation.z = Math.atan2(yb - ya, xb - xa);
    }
    add(g, new THREE.TorusGeometry(R2, 0.22, 6, 32), 'courroie', x, y, -14 + dz);
  }
}

// =====================================================
// 10. GARDE-COURROIE (approx., vue 35290000)
// =====================================================
{
  const g = part('garde', {
    titre: 'Garde-courroie', num: '—', plan: 'FRAME/35290000.pdf (vue générale)',
    mat: 'Tôle', poids: '', fidele: false,
    note: 'Jaune et sale comme sur la photo de terrain. Contour pris sur la vue générale : 50 po de long, 24 po de haut, grille ronde devant le volant. Les plans du garde sont dans 65 COMPRESSEUR/GARDE COMPRESEUR.'
  }, [0, 0, -26]);
  const s = new THREE.Shape();
  s.moveTo(-32.5, 0.5); s.lineTo(17.5, 0.5); s.lineTo(17.5, 14);
  s.quadraticCurveTo(17.5, 24, 5, 24); s.lineTo(-30, 24);
  s.quadraticCurveTo(-32.5, 24, -32.5, 21.5); s.closePath();
  s.holes.push(new THREE.Path().absarc(-20, 13, 8.8, 0, Math.PI * 2, true));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 2, curveSegments: 24 });
  add(g, geo, 'jaune', 0, 0, -22);   // tôle peinte jaune, sale (photo de terrain)
  // grille de métal déployé devant le volant, avec anneau
  const gr = add(g, new THREE.CircleGeometry(8.8, 48), 'grille', -20, 13, -22.05, true);
  const uv = gr.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3);
  gr.rotation.y = Math.PI;
  add(g, new THREE.TorusGeometry(8.8, 0.35, 8, 48), 'jaune', -20, 13, -22.1);
  // boulons du couvercle sur le pourtour
  for (const [bx, by] of [[-31.5, 2], [-31.5, 21], [-12, 1.5], [10, 1.5], [16.5, 2], [16.5, 13], [-12, 23.4], [6, 23.2]]) boulon(g, bx, by, -22.4, 'z', -1, 0.42);
  // logo MRI peint
  const logo = add(g, new THREE.PlaneGeometry(18, 9), 'logo', -1, 9.5, -22.4, true);
  logo.rotation.y = Math.PI; logo.castShadow = false;
  // courroies visibles par la grille
  for (const dz of [-1.5, 0, 1.5]) {
    const b = add(g, new THREE.TorusGeometry(8.95, 0.32, 6, 48), 'courroie', COMP_X, 13, -14 + dz * 0.35, false);
    b.scale.set(1, 1, 0.6); b.visible = true;
  }
}

// =====================================================
// 11. RÉSERVOIR D'AIR + SUPPORT (MR000020-90)
// =====================================================
{
  const g = part('reservoir', {
    titre: 'Réservoir d\'air et support', num: 'Support MR000020-90', plan: 'FRAME/351233100.pdf (item 19)',
    mat: 'Support acier 44W 1/4 po', poids: '', fidele: false,
    note: 'Le support est sur le plan du frame. Le réservoir est simplifié : position et diamètre pris sur la vue générale (bout arrière, 16 po de diamètre).'
  }, [-20, 0, 0]);
  const r = 8, x0 = XR + 5, x1 = XR + 13.5;
  add(g, cylAx(r, x1 - x0, 'x', 48), 'galva', (x0 + x1) / 2, 9.5, 0);
  // deux fonds bombés et leurs cordons de soudure
  for (const [xx, sx] of [[x0, -1], [x1, 1]]) {
    const dome = add(g, new THREE.SphereGeometry(r, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2), 'galva', xx, 9.5, 0);
    dome.rotation.z = -sx * Math.PI / 2; dome.scale.set(1, 0.45, 1);
    const t = add(g, new THREE.TorusGeometry(r + 0.03, 0.18, 6, 48), 'galva', xx, 9.5, 0); t.rotation.y = Math.PI / 2;
  }
  for (const x of [x0 + 1.6, x1 - 1.6]) berceau(g, x, 0.38, 9.5, 0, r, 12);
  // soupape de sûreté (laiton, anneau), purge au bas, manomètre
  add(g, cyl(0.7, 2.2, 16), 'laiton', x0 + 2, 9.5 + r + 1.0, 0);
  add(g, cyl(0.45, 1.6, 12), 'laiton', x0 + 2, 9.5 + r + 2.8, 0);
  add(g, new THREE.TorusGeometry(0.55, 0.12, 6, 16), 'laiton', x0 + 2, 9.5 + r + 3.9, 0);
  add(g, cyl(0.5, 2.0, 12), 'laiton', x0 + 4.5, 9.5 - r - 0.4, 2);
  add(g, box(1.6, 0.3, 0.3, 0.05), 'rougeVif', x0 + 5.1, 9.5 - r - 1.1, 2);
  // sortie d'air vers l'extérieur (vanne à bille 2 po)
  add(g, cylAx(1.25, 12, 'x', 20), 'galva', XR - 3, 11, 0, false);
  add(g, box(2.6, 2.6, 2.6, 0.4), 'laiton', XR - 7, 11, 0, false);
  for (const dx of [-1.6, 1.6]) add(g, hexGeo(2.6, 0.7, 'x'), 'laiton', XR - 7 + dx, 11, 0);
  add(g, box(0.5, 0.3, 5.5, 0.1), 'rougeVif', XR - 7, 12.8, 1.8, false);
  // tuyau compresseur -> réservoir
  tresse(g, [[COMP_X - 8.5, 19.5, COMP_Z], [-31.6, 22.4, 1.6], [-35.2, 22.2, 0.6], [-36.5, 18.8, 0]], 0.85);
  add(g, cyl(1.35, 1.2, 20), 'galva', -36.5, 9.5 + r + 0.2, 0);                          // manchon soudé
}

// =====================================================
// 11b. LIGNE D'AIR : FILTRE PARKER, TUYAUTERIE GALVANISÉE, VANNE À ACTIONNEUR, BOYAUX TRESSÉS (photo de terrain)
// =====================================================
{
  const g = part('ligne', {
    titre: 'Ligne d\'air (filtre, vanne, boyaux)', num: '—', plan: 'Photo de terrain (2026-09-15)',
    mat: 'Filtre Parker, tuyau fileté galvanisé, vanne à bille à actionneur, boyaux à tresse inox', poids: '', fidele: false,
    note: 'D\'après la photo de terrain : filtre Parker (tête jaune, cuve grise) fixé au châssis, tuyauterie filetée galvanisée avec té et coudes, vanne à bille à actionneur bleu, boyaux à tresse d\'acier inoxydable vers le bloc et le réservoir. Emplacements et cotes approximatifs.'
  }, [0, 0, 14]);
  const Y = 28.5, Z = 22;
  // filtre : tête jaune, étiquette, cuve grise, purge, support boulonné à la poutre
  const fx = -38;
  add(g, box(5.2, 3.6, 5.2, 0.4), 'jaune', fx, Y, Z);
  const et = add(g, new THREE.PlaneGeometry(3.4, 0.85), 'parker', fx, Y + 0.6, Z - 2.63, true); et.rotation.y = Math.PI;
  add(g, cyl(2.0, 1.0, 28), 'jaune', fx, Y - 2.2, Z);
  add(g, cyl(1.85, 12, 28), 'cuve', fx, Y - 8.7, Z);
  add(g, cyl(1.5, 1.2, 20), 'cuve', fx, Y - 15.2, Z);
  add(g, cyl(0.35, 1.2, 10), 'laiton', fx, Y - 16.3, Z);
  add(g, box(6, 6, 0.4, 0.08), 'rouge', fx, Y, Z + 3.0);
  for (const [dx, dy] of [[-2.3, 2.3], [2.3, 2.3], [-2.3, -2.3], [2.3, -2.3]]) boulon(g, fx + dx, Y + dy, Z + 2.8, 'z', -1, 0.38);
  // tuyauterie galvanisée filetée : filtre → té → vanne → coude vers le bas
  const tuyau = (pts, r = 0.95) => { const m = add(g, pipeGeo(pts, r, r * 1.6, 16), 'galva'); return m; };
  const raccord = (x, y, z, axis, r = 1.3, l = 2.2) => add(g, cylAx(r, l, axis, 20), 'galva', x, y, z);
  tuyau([[fx + 2.6, Y, Z], [-29, Y, Z]]);
  raccord(fx + 3.2, Y, Z, 'x', 1.25, 1.4);                     // mamelon fileté
  add(g, box(3.0, 2.8, 2.8, 0.3), 'galva', -28, Y, Z);         // té
  for (const xx of [-31, -25]) for (let k = 0; k < 4; k++) add(g, cylAx(1.0, 0.12, 'x', 16), 'zinc', xx + (k - 1.5) * 0.3, Y, Z, false); // filets apparents
  tuyau([[-27, Y, Z], [-22.5, Y, Z]]);
  // vanne à bille et actionneur pneumatique bleu
  add(g, cylAx(1.6, 3.6, 'x', 20), 'laiton', -21, Y, Z);
  for (const dx of [-2, 2]) add(g, hexGeo(3.0, 0.8, 'x'), 'zinc', -21 + dx, Y, Z);
  add(g, box(1.4, 1.6, 1.4, 0.2), 'zinc', -21, Y + 1.8, Z);
  add(g, box(5.0, 3.0, 3.4, 0.35), 'actionneur', -21, Y + 4.0, Z);
  for (const dx of [-2.6, 2.6]) add(g, box(0.4, 2.6, 3.0, 0.12), 'actionneur', -21 + dx, Y + 4.0, Z);
  add(g, cyl(0.6, 0.8, 16), 'jaune', -21, Y + 5.9, Z);           // indicateur de position
  tuyau([[-19.4, Y, Z], [-15, Y, Z], [-14, Y - 4, Z - 1]], 0.95);
  // boyaux à tresse inox : vers le collecteur du bloc et, par le té, vers le réservoir
  tresse(g, [[-14, Y - 4.5, Z - 1.2], [-12, Y - 10, Z - 6], [COMP_X + 9, 20, COMP_Z + 6], [COMP_X + 8.5, 19.8, COMP_Z + 1]], 0.9);
  tresse(g, [[-28, Y - 1.6, Z], [-28, Y - 8, Z - 1.5], [-31, 14.5, 13], [-36, 12, 9.2]], 0.85);
  add(g, cylAx(1.35, 1.4, 'z', 20), 'galva', -36, 12, 7.7);                                 // manchon soudé sur le réservoir
  // câble du solénoïde de l'actionneur
add(g, pipeGeo([[-18.6, Y + 4, Z - 1], [-16.5, Y + 4, Z - 1], [-15, 31.25, ZS - 2], [27, 31.25, ZS - 2], [30, 31.25, ZS - 4.4], [34, 33.6, ZS - 8], [XC + 6.5, 33.6, 3.5], [XC + 6.5, 35.2, 3.5]], 0.24, 1.6, 8), 'caoutchouc');
  for (const xx of [-10, 2, 14, 26]) add(g, box(0.5, 0.62, 0.8, 0.08), 'noir', xx, 31.2, ZS - 2);   // attaches sur le dessus de la poutre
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
  // posée sur la tablette du haut (elle la traversait)
  add(g, box(8, 18, 14, 0.3), 'inox', x, 35 + 9, 0);
  add(g, box(0.35, 16.6, 12.6, 0.12), 'inox', x - 4.15, 44, 0);                             // porte
  for (const y of [38, 50]) { add(g, box(0.8, 1.6, 0.9, 0.2), 'inox', x - 4.5, y, 5.8); add(g, box(0.35, 0.9, 1.8, 0.1), 'noir', x - 4.9, y, 5.8); } // loquets
  for (const y of [37.5, 50.5]) add(g, cyl(0.28, 2.2, 10), 'inox', x - 4.3, y, -6.5);       // charnières
  // presse-étoupes sous la boîte
  for (const z of [-3.5, 0, 3.5]) { add(g, hexGeo(1.4, 0.6, 'y'), 'laiton', x, 34.4, z); add(g, cyl(0.45, 1.4, 12), 'noir', x, 33.5, z); }
  add(g, box(0.5, 14.3, 12, 0.1), 'rouge', x + 1, 16.5 + 7.15, 0);
  for (const [dy, dz] of [[-6.5, -5.3], [-6.5, 5.3], [6.5, -5.3], [6.5, 5.3]]) boulon(g, x + 0.7, 23.65 + dy, dz, 'x', -1, 0.38);
}
{
  const g = part('admission', {
    titre: 'Admission d\'air (Détail A)', num: 'Adapteur 45° 4546S, connecteur 8346-202', plan: 'FRAME/35290000.pdf (détail A)',
    mat: '', poids: '', fidele: false,
    note: 'Filtre et réducteur fixés sur la plaque de 14 5/16 po (4 trous Ø 0,3437). Boyau vers le compresseur ajouté pour la lecture du modèle.'
  }, [18, 0, -8]);
  const x = XC + 3.5;
  add(g, cyl(3.2, 9, 36), 'acier', x, 20, 0);
  for (let i = 0; i < 8; i++) add(g, cyl(3.28, 0.3, 36), 'acier', x, 16.9 + i * 0.9, 0, false);  // plis du boîtier
  for (const y of [16.2, 23.8]) add(g, cyl(3.5, 0.9, 32), 'zinc', x, y, 0);
  add(g, cyl(1.0, 0.9, 16), 'zinc', x, 24.7, 0);
  add(g, new THREE.CylinderGeometry(3.2, 1.6, 6, 32), 'acier', x, 12.5, 0);
  add(g, cyl(1.8, 1.5, 24), 'zinc', x, 9, 0);
  for (const y of [8.4, 9.6]) add(g, new THREE.TorusGeometry(1.85, 0.16, 6, 24).rotateX(Math.PI / 2), 'zinc', x, y, 0);
  const hose = new THREE.Mesh(boyauGeo([[x, 8.3, 0], [x - 3, 4, 2], [10, 22, 10], [COMP_X + 8, 25, COMP_Z + 4], [COMP_X + 5, 22, COMP_Z + 2]], 1.5, 0.75, 0.06), PLACEHOLDER);
  boxUV(hose.geometry); hose.userData.mat = 'boyau'; hose.castShadow = true; hose.userData.partId = 'admission'; g.add(hose);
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
    titre: 'Essieu assemblé', num: '3110110-ASS', plan: 'ESSIEUX ASSEMBLER/3110110-ASS.pdf',
    mat: 'Shaft 3110110-10, roues 3115010 (x2), hubs 35270204-2 (x2)', poids: '1155,8 lb', fidele: false,
    note: 'Arbre soudé de 56 1/8 po. Le diamètre des roues (27 po) est estimé : le plan de la roue 3115010 n\'est pas dans le dossier.'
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
    titre: 'Timon', num: '—', plan: 'FRAME/P015125-C002-F01@F31-01.pdf (vue iso)',
    mat: 'Tube carré (approx.)', poids: '', fidele: false,
    note: 'Ajouté d\'après la vue isométrique de Forcetech (projet CUBEX / MRI R-55). Longueur et angle approximatifs.'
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
  const t = setUse({ base: 0x4a4844, fade: 0, wear: 0, rust: 0.03, oil: 0.35, dust: 0.5, mud: 0.9, crust: 0, streaks: 0, rough: 0.8, seed: 5, N: 1024 });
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
dimLine([XR - 9.5, GROUND_Y + 0.2, ZS + 6], [XF + 9.5, GROUND_Y + 0.2, ZS + 6], '113 3/8 po (hors-tout)', [0, 0, 14]);
dimLine([XR - 4, GROUND_Y + 0.2, -ZS], [XR - 4, GROUND_Y + 0.2, ZS], '57 po', [-16, 0, 0]);
dimLine([XF + 4, -SKID_H, -ZF - 2], [XF + 4, H + 0.3, -ZF - 2], '67 1/4 po', [14, 0, 0]);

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
document.querySelectorAll('[data-toggle]').forEach(btn => {
  btn.addEventListener('click', () => {
    const k = btn.dataset.toggle; const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', on);
    if (k === 'cotes') dims.visible = on;
    else if (k === 'transparent') PARTS.filter(g => ['structure', 'toit', 'poutres', 'garde'].includes(g.name)).forEach(g => g.traverse(o => {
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
  iso: [[175, 95, 195], [0, 10, 0]],
  cote: [[0, 14, -290], [0, 14, 0]],
  avant: [[300, 16, 0], [0, 14, 0]],
  dessus: [[0, 330, 0.1], [0, 0, 0]],
  operateur: [[-120, 45, -150], [-18, 16, -10]],
  detail: [[-75, 30, -95], [-25, 20, -22]],
  roue: [[40, -5, 110], [0, -12, 30]],
  photo: [[30, 78, 135], [-14, 12, 2]],
};
let tween = null;
function tweenTo(target, pos, ms = 700) {
  tween = { t0: performance.now(), ms, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: pos, toT: target };
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
  const [p, t] = VIEWS[b.dataset.view]; tweenTo(new THREE.Vector3(...t), new THREE.Vector3(...p));
}));

// ---------- Export GLB (mètres, Y en haut, origine au sol : même repère que r55.glb du jeu) ----------
async function exportGLB() {
  const t = explodeT; explodeT = 0; applyExplode();
  if (selected) select(null);
  const vis = PARTS.map(g => g.visible); PARTS.forEach(g => (g.visible = true));
  root.scale.setScalar(0.0254); root.position.set(0, -GROUND_Y * 0.0254, 0);
  root.updateMatrixWorld(true);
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
  a.download = 'SM_Compresseur_R55.glb'; a.click();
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
