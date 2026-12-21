// Surcompresseur (booster) des Cubex : CUBEX/MRI R-55 BOOSTER RECIPROCATING (Machines Roger / ForceTech,
// manuel de pièces P15125-MRI, section 2, pages F03 à F05). Version 2 : l'ensemble moteur + bloc alternatif
// + réservoir est monté dans sa remorque R-55 (cage, toit, essieu, timon, vérins, boîtier de commande).
// Unités : pouces. Axe X = longueur (+X = bout du timon), Y = hauteur (0 = dessus du plancher), Z = largeur.
// Côté -Z = côté garde-courroie (vue de côté F03). Export GLB en mètres, origine au sol.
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

const GROUND_Y = -27.75;   // plancher à ≈ 705 mm du sol (vue de côté F03)

const root = new THREE.Group();
root.name = 'SM_Surcompresseur_R55_Booster';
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
  moteurBleu: { base: 0x2b6a95, fade: 0.3, wear: 0.4, rust: 0.35, oil: 0.5, dust: 0.55, mud: 0.2, streaks: 0.55, rough: 0.55, seed: 113, N: 512 },
  gris: { base: 0x8f9394, fade: 0.15, wear: 0.35, rust: 0.3, oil: 0.3, dust: 0.6, mud: 0.2, streaks: 0.5, rough: 0.55, seed: 127, N: 512 },
  noirPeint: { base: 0x1d1e1f, fade: 0.25, wear: 0.45, rust: 0.45, oil: 0.5, dust: 0.6, mud: 0.3, streaks: 0.5, rough: 0.6, seed: 131, N: 512 },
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
  ['R-55 BOOSTER RECIPROCATING', 'S/N : 7582-07-98', '1000 V 50 Hz · 75 HP', 'POIDS VIDE : 4600 LB'].forEach((t, i) => x.fillText(t, 22, 98 + i * 38));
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
    if (prev.distanceTo(p1) > 0.05) path.add(new THREE.LineCurve3(prev, p1));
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

// ---------- Cotes principales (manuel CUBEX/MRI R-55 BOOSTER RECIPROCATING, P15125-MRI-F03-03) ----------
// Hors-tout 3928,05 mm (154 5/8 po), timon -> essieu 2653,45 mm, essieu -> arrière 1274,60 mm,
// largeur du cadre 1541,45 mm (60 11/16 po), 2056,25 mm aux manivelles des vérins, voie 1463,23 mm,
// hauteur 2018,22 mm (79 1/2 po). Les autres cotes sont mesurées à l'échelle sur la vue de côté F03.
const XR = -46.25;     // bout arrière (sortie d'air vers la foreuse)
const XF = 46.25;      // bout avant (timon, boîtier de commande)
const ZS = 30.35;      // demi-largeur du cadre (1541 mm)
const H = 51.5;        // dessus du toit au-dessus du plancher (2018 mm hors-tout)
const SKID_H = 3.5;    // ceinture du plancher (pleine largeur)
const BELLY_Z = 15.5;  // demi-largeur du caisson bas entre les roues (vue de bout F03)
const BELLY_Y = -13;   // dessous du caisson (≈ 375 mm du sol)
const AXLE_X = -3;     // essieu : 2653 mm du bout du timon
const XH = XF - 14;    // début du capot incliné au-dessus du boîtier de commande (F04)
const MX = 18, MY = 11.5;        // axe du moteur (parallèle à Z)
const BX = -14, BY = 11.5;       // axe du vilebrequin du booster
const ZG = -21;                  // plan des courroies (côté garde, -Z)

// =====================================================
// 1. PLANCHER DU BOOSTER (5000082 BOOSTER SKID WELDMENT)
// =====================================================
{
  const g = part('plancher', {
    titre: 'Plancher (skid) du booster', num: '5000082', plan: 'F04 rep. 2 · F05',
    mat: 'Acier soudé, peint rouge', poids: '', fidele: true,
    note: 'Plancher rouge qui porte le moteur, le bloc, le garde et le réservoir (F05). Le caisson bas est plus étroit pour laisser passer les roues (vue de bout F03).'
  }, [0, -16, 0]);
  const plan = [[XR, -ZS], [XF, -ZS], [XF, ZS], [XR, ZS]];
  // ceinture pleine largeur
  const skid = new THREE.Shape(plan.map(p => new THREE.Vector2(p[0], p[1])));
  skid.holes.push(new THREE.Path(plan.map(([x, z]) => new THREE.Vector2(x * 0.99, z * 0.985))));
  const sg = new THREE.ExtrudeGeometry(skid, { depth: SKID_H, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1 });
  sg.rotateX(Math.PI / 2); sg.translate(0, -0.12, 0);
  add(g, sg, 'rouge', 0, 0, 0);
  // caisson bas entre les roues, bouts chanfreinés
  const belly = extrudeXY([[XR + 2, -SKID_H], [XR + 8, BELLY_Y], [XF - 8, BELLY_Y], [XF - 2, -SKID_H]], 2 * BELLY_Z, [], 0.15);
  add(g, belly, 'rouge', 0, 0, -BELLY_Z);
  // plaque de plancher
  add(g, plateXZ(plan.map(([x, z]) => [x * 0.995, z * 0.99]), 0.375), 'rouge.mi', 0, 0.38, 0);
  for (const x of [-30, -10, 10, 30]) add(g, box(3, SKID_H - 0.5, 2 * ZS - 2, 0.1), 'rouge', x, -SKID_H / 2 - 0.3, 0);
  for (const z of [-ZS + 0.3, ZS - 0.3]) soudure(g, [XR, 0.05, z], [XF, 0.05, z], 0.2);
  // trous de vidange
  for (const x of [-36, -2, 34]) for (const z of [-26, 26]) add(g, cyl(0.9, 0.5, 16), 'creux', x, 0.42, z, false);
  // fourreau du timon sous le caisson
  add(g, box(30, 5.5, 5.5, 0.2), 'rouge', XF - 13, -6.25, 0);
}

// =====================================================
// 2. CADRE / CAGE (5000084 FRAME ASSEMBLY)
// =====================================================
{
  const g = part('cadre', {
    titre: 'Cadre (cage)', num: '5000084', plan: 'F04 rep. 1 · F07 (frame assembly)',
    mat: 'Tube carré 3 po, peint rouge', poids: '', fidele: false,
    note: 'Cage tubulaire de 1541 mm de large avec une lisse à mi-hauteur (≈ 640 mm du plancher) et un capot incliné au bout du timon (F03, F04). Position des montants intermédiaires mesurée sur la vue de côté F03 ; le détail des tubes est à la page F07 (pas encore copiée).'
  });
  const P = 3;
  const xs = [XR + 1.5, -20, 4, 29, XF - 1.5];
  for (const x of xs) for (const z of [-ZS + 1.5, ZS - 1.5]) {
    const h = x >= XF - 2 ? H - 9.5 : H - 0.2;
    add(g, box(P, h, P, 0.3), 'rouge', x, h / 2, z);
    for (const y of [0.25]) {
      soudure(g, [x - 1.55, y, z - 1.55], [x + 1.55, y, z - 1.55], 0.22);
      soudure(g, [x - 1.55, y, z + 1.55], [x + 1.55, y, z + 1.55], 0.22);
    }
  }
  const rail = (x1, z1, x2, z2, h, y, th = 2.5) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const r = add(g, box(len, h, th, 0.2), 'rouge', (x1 + x2) / 2, y, (z1 + z2) / 2);
    r.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    return r;
  };
  for (const z of [-ZS + 1.5, ZS - 1.5]) {
    rail(XR, z, XH, z, 3, H - 1.5, 3);          // lisse du haut
    rail(XR, z, XF, z, 3, 25, 3);               // lisse à mi-hauteur
    // montant incliné du capot
    const a = new THREE.Vector3(XH, H - 1.5, z), b = new THREE.Vector3(XF - 1.5, H - 9.5, z);
    const m = add(g, box(a.distanceTo(b), 3, 3, 0.2), 'rouge', (a.x + b.x) / 2, (a.y + b.y) / 2, z);
    m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  }
  for (const x of [XR + 1.5, XH]) rail(x, -ZS + 3, x, ZS - 3, 3, H - 1.5, 3);
  rail(XF - 1.5, -ZS + 3, XF - 1.5, ZS - 3, 3, H - 11, 3);
  rail(XR + 1.5, -ZS + 3, XR + 1.5, ZS - 3, 3, 25, 3);
  // plat vertical qui porte le bloc de distribution
  add(g, box(3, 22, 0.5, 0.08), 'rouge', -33, 37.5, -ZS + 1.25);
  // traverses à mi-hauteur qui portent l'admission et les filtres
  for (const x of [-20, 4, 29]) rail(x, -ZS + 3, x, ZS - 3, 3, 25, 3);
  // goussets aux pieds des montants d'angle
  const gus = extrudeXY([[0, 0], [8, 0], [0, 14]], 0.5, [], 0.06);
  for (const z of [-ZS + 0.25, ZS - 0.75]) {
    add(g, gus, 'rouge', XR + 3, 0, z);
    const gb = add(g, gus, 'rouge', XF - 3, 0, z); gb.rotation.y = Math.PI; gb.position.z = z + 0.5;
  }
  // oreilles de levage en haut des bouts (vue de côté F03)
  const eye = extrudeXY([[0, -2.2], [4, -2.2], [5.2, 0], [4, 2.2], [0, 2.2]], 0.75, [roundedRectPath(2.4, -1.1, 2.2, 2.2, 1.1)], 0.08);
  for (const z of [-ZS + 3, ZS - 3.75]) {
    const e = add(g, eye, 'rouge', XR, H - 2, z); e.rotation.y = Math.PI; e.position.z += 0.75;
    add(g, eye, 'rouge', XF, H - 12, z);
  }
  // plaque signalétique rivetée sur la face de la lisse de côté (elle dépassait du montant, ses rivets flottaient)
  const px = -36, py = 25, pz = ZS + 0.02;
  add(g, box(5.7, 2.75, 0.06, 0.02), 'galva', px, py, pz);
  const pl = add(g, new THREE.PlaneGeometry(5.6, 2.65), 'plaque', px, py, pz + 0.036, true);
  for (const dx of [-2.6, 2.6]) for (const dy of [-1.15, 1.15]) add(g, new THREE.SphereGeometry(0.11, 8, 6), 'acier', px + dx, py + dy, pz + 0.04);
  pl.castShadow = false;
}

// =====================================================
// 3. TOIT ET CAPOT (partie du 5000084)
// =====================================================
{
  const g = part('toit', {
    titre: 'Toit et capot incliné', num: '5000084 (partie)', plan: 'F03 · F04',
    mat: 'Tôle d\'acier peinte rouge', poids: '', fidele: false,
    note: 'Toit plat avec un capot incliné au-dessus du boîtier de commande, au bout du timon (F04). Épaisseur estimée.'
  }, [0, 30, 0]);
  add(g, box(XH - XR + 1.5, 0.19, 2 * ZS + 1, 0.06), 'rouge.dessus', (XR + XH) / 2 - 0.25, H + 0.1, 0);
  const a = new THREE.Vector3(XH, H + 0.1, 0), b = new THREE.Vector3(XF + 0.5, H - 8.6, 0);
  const cap = add(g, box(a.distanceTo(b), 0.19, 2 * ZS + 1, 0.06), 'rouge.dessus', (a.x + b.x) / 2, (a.y + b.y) / 2, 0);
  cap.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  // rebords pliés
  for (const z of [-ZS - 0.4, ZS + 0.4]) add(g, box(XH - XR + 1.5, 1.5, 0.19, 0.05), 'rouge', (XR + XH) / 2 - 0.25, H - 0.6, z);
  for (let i = 0; i < 5; i++) for (const z of [-ZS + 1.5, ZS - 1.5]) boulon(g, XR + 4 + i * 18.5, H + 0.2, z, 'y', 1, 0.5, 'acier.dessus');
}

// =====================================================
// 4. VÉRINS (3112815 JACK ASSEMBLY x4, 3110908 JACK HANDLE x4)
// =====================================================
{
  const g = part('jacks', {
    titre: 'Vérins et manivelles', num: '3112815 (x4) + 3110908 (x4)', plan: 'F04 rep. 3 et 4',
    mat: 'Vérins à manivelle', poids: '', fidele: true,
    note: 'Un vérin à chaque coin, manivelle vers l\'extérieur : 2056 mm de large aux manivelles (F03). Pieds descendus au sol, remorque calée.'
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const jg = new THREE.Group();
    const x = sx * (XF - 3), z = sz * (ZS + 2.2);
    jg.position.set(x, 0, z);
    jg.userData.explodeDir = sx;
    jg.userData.id = 'jacks';
    g.add(jg);
    add(jg, box(3, 24, 3, 0.2), 'rouge', 0, 6, 0);                                   // tube extérieur
    add(jg, box(3.6, 3.2, 3.6, 0.25), 'rouge', 0, 19.6, 0);                          // boîtier d'engrenage
    const yb = GROUND_Y + 0.6, ht = -6 - yb;
    add(jg, box(2.4, ht, 2.4, 0.15), 'zinc', 0, yb + ht / 2, 0);                     // tube intérieur
    for (let k = 0; k < 4; k++) add(jg, cylAx(0.32, 2.45, 'x', 12), 'creux', 0, yb + 3 + k * 2.6, 0, false);
    add(jg, box(7, 0.6, 7, 0.15), 'acier', 0, GROUND_Y + 0.3, 0);                    // semelle
    add(jg, box(2.8, 1.2, 2.8, 0.15), 'acier', 0, GROUND_Y + 1.2, 0);
    add(jg, box(6, 10, 0.5, 0.1), 'rouge', 0, 4, -sz * 1.75);                        // plaque de fixation
    for (const [dx, dy] of [[-2, -3.5], [2, -3.5], [-2, 3.5], [2, 3.5]]) boulon(jg, dx, 4 + dy, -sz * 2.0, 'z', sz, 0.45);
    // manivelle 3110908 : sort vers l'extérieur jusqu'à 2056 mm hors-tout
    const crank = new THREE.Mesh(pipeGeo([[0, 21.2, 0], [0, 22.4, 0], [0, 22.4, sz * 6.5], [0, 18.5, sz * 6.5]], 0.38, 0.9, 10), PLACEHOLDER);
    boxUV(crank.geometry); crank.userData.mat = 'rouge'; crank.castShadow = true; crank.userData.partId = 'jacks';
    jg.add(crank);
    add(jg, cylAx(0.6, 3.2, 'z', 14), 'noir', 0, 18.5, sz * 8.0);
  }
  g.traverse(o => { if (o.isMesh) o.userData.partId = 'jacks'; });
}

// =====================================================
// 5. BOÎTIER DE COMMANDE (0300030-ASS COMPRESSOR CONTROL PANEL)
// =====================================================
{
  const g = part('commande', {
    titre: 'Boîtier de commande du compresseur', num: '0300030-ASS', plan: 'F04 rep. 11',
    mat: 'Boîtier en tôle grise', poids: '', fidele: false,
    note: 'Grand boîtier gris au bout du timon, porte tournée vers l\'extérieur (F03, F04). Moteur 1000 V 50 Hz. Dimensions mesurées à l\'échelle sur les vues.'
  }, [24, 0, 0]);
  const x = XF - 7.5, w = 9, h = 40, d = 34, y0 = 2;
  add(g, box(w, h, d, 0.4), 'gris', x, y0 + h / 2, 0);
  add(g, box(0.4, h - 2, d - 2, 0.15), 'gris', x + w / 2 + 0.2, y0 + h / 2, 0);        // porte
  // ouïes de ventilation verticales (lignes de la vue iso F03)
  for (let k = 0; k < 12; k++) add(g, box(0.25, h - 14, 0.5, 0.08), 'creux', x + w / 2 + 0.42, y0 + h / 2 - 2, -13 + k * 2.4, false);
  for (const z of [-15.2, 15.2]) for (const y of [y0 + 7, y0 + h - 7]) add(g, cyl(0.3, 2.4, 10), 'gris', x + w / 2 + 0.3, y, z);
  for (const y of [y0 + 12, y0 + h - 12]) { add(g, box(0.9, 1.6, 0.9, 0.2), 'gris', x + w / 2 + 0.8, y, -14); add(g, box(0.4, 0.9, 1.9, 0.1), 'noir', x + w / 2 + 1.2, y, -14); }
  // sectionneur et presse-étoupes
  add(g, box(1.6, 5, 2.2, 0.3), 'noir', x + w / 2 + 1, y0 + h / 2, 12);
  for (const z of [-8, 0, 8]) { add(g, hexGeo(1.4, 0.6, 'y'), 'laiton', x, y0 - 0.3, z); add(g, cyl(0.45, 1.4, 12), 'noir', x, y0 - 1.2, z); }
  // câble d'alimentation 1000 V vers le moteur
  const cab = add(g, pipeGeo([[x - 2, y0 + 1, 10], [x - 6, 1.2, 15], [MX + 9, 1.2, 15], [MX + 4.5, MY + 9, 6]], 0.55, 3, 10), 'caoutchouc');
}

// =====================================================
// 6. MOTEUR ÉLECTRIQUE 75 HP (2000100) + POULIE (3V, clavette)
// =====================================================
{
  const g = part('moteur', {
    titre: 'Moteur électrique 75 HP', num: '2000100', plan: 'F05 rep. 14 (+ 15 poulie, 16 clavette)',
    mat: 'Moteur 1000 V 50 Hz, 75 HP, bleu', poids: '', fidele: true,
    note: 'Moteur bleu fixé sur des rails du plancher, poulie côté garde-courroie (F05). Visible devant le garde sur la vue de côté F03. Carcasse 365T estimée (Ø 19 po).'
  }, [0, 0, 22]);
  const R = 9.5;
  add(g, cylAx(R, 22, 'z', 48), 'moteurBleu', MX, MY, 1);
  for (let k = 0; k < 40; k++) {
    const a = k / 40 * Math.PI * 2;
    if (Math.sin(a) < -0.7) continue;
    const f = add(g, box(0.4, 2.4, 20.5, 0.08), 'moteurBleu', MX + Math.cos(a) * (R + 1), MY + Math.sin(a) * (R + 1), 1.3, false);
    f.rotation.z = a - Math.PI / 2;
  }
  for (const z of [-10.3, 12.3]) add(g, cylAx(R + 0.4, 1.4, 'z', 48), 'moteurBleu', MX, MY, z);
  capotVentilateur(g, MX, MY, 13, 6.2, R + 0.2, 'moteurBleu');
  for (const z of [-7, 9]) add(g, box(16, 1.8, 3.2, 0.2), 'moteurBleu', MX, 2.1, z);           // pattes
  // rails du plancher (glissières de tension)
  for (const z of [-7, 9]) add(g, box(22, 1.2, 4, 0.15), 'acier', MX, 0.95, z);
  for (const dx of [-6, 6]) for (const z of [-7, 9]) boulon(g, MX + dx, 3.0, z, 'y', 1, 0.55);
  add(g, box(7, 6, 8, 0.4), 'moteurBleu', MX, MY + 11, 4);                                    // boîte à bornes
  const eb = add(g, new THREE.TorusGeometry(1.4, 0.4, 10, 24), 'acier', MX, MY + 12.4, -4); eb.rotation.y = Math.PI / 2;
  add(g, cyl(0.45, 1.6, 12), 'acier', MX, MY + 10.3, -4);
  const np = add(g, new THREE.PlaneGeometry(3.6, 2.2), 'plaque', MX - 3.5, MY + 6.8, 10.1, true); np.rotation.x = -0.6;
  // arbre, clavette, poulie à 3 gorges
  add(g, cylAx(1.2, 10, 'z', 16), 'acier', MX, MY, -14.5, false);
  add(g, cylAx(4.2, 3.2, 'z', 40), 'fonte', MX, MY, ZG);
  for (const dz of [-0.9, 0, 0.9]) { const t = add(g, new THREE.TorusGeometry(4.2, 0.28, 6, 40), 'creux', MX, MY, ZG + dz, false); }
}

// =====================================================
// 7. BLOC SURCOMPRESSEUR ALTERNATIF (3110805-ASS BOOSTER COMPRESSOR) + SUPPORT (5000087) + VOLANT
// =====================================================
{
  const g = part('support', {
    titre: 'Support du compresseur', num: '5000087', plan: 'F05 rep. 8',
    mat: 'Acier', poids: '', fidele: false,
    note: 'Base boulonnée au plancher sous le bloc (F05). Dimensions estimées.'
  }, [0, -6, 0]);
  add(g, box(20, 2.5, 18, 0.2), 'fonte', BX, 1.6, -2);
  for (const dx of [-8, 8]) for (const dz of [-7, 7]) boulon(g, BX + dx, 2.85, -2 + dz, 'y', 1, 0.55);
}
{
  const g = part('booster', {
    titre: 'Bloc surcompresseur alternatif', num: '3110805-ASS', plan: 'F05 rep. 4 (+ 6 volant 3110805)',
    mat: 'Fonte, noir', poids: '', fidele: false,
    note: 'Compresseur alternatif à deux cylindres en V, noir (F05). Reçoit l\'air du réseau (700 pi³/min à 90 psi) et le monte jusqu\'à 350 psi max. Volant à rayons côté garde. Formes d\'après la vue éclatée, cotes estimées.'
  }, [0, 22, 0]);
  // carter
  add(g, new RoundedBoxGeometry(17, 12, 15, 3, 1.5), 'fonte', BX, 2.85 + 6, -2);
  add(g, cylAx(1.1, 0.4, 'z', 24), 'chrome', BX + 5, 6, -2 + 7.6, false);                   // voyant d'huile
  add(g, new THREE.CircleGeometry(0.9, 24), 'verre', BX + 5, 6, -2 + 7.82, true);
  add(g, hexGeo(1.0, 0.6, 'z'), 'acier', BX - 5, 3.8, -2 + 7.7);
  add(g, cyl(0.7, 2.2, 16), 'noir', BX + 6, 16, 3);                                          // reniflard
  // deux cylindres en V (ailettes), culasses
  for (const a of [-0.6, 0.6]) {
    const cg = new THREE.Group();
    cg.position.set(BX, 14, -2);
    cg.rotation.z = a;
    cg.userData.id = 'booster';
    g.add(cg);
    add(cg, cyl(3.6, 9, 28), 'fonte', 0, 4.5, 0);
    for (let i = 0; i < 12; i++) add(cg, new THREE.CylinderGeometry(5.0, 5.0, 0.26, 28), 'fonte', 0, 1 + i * 0.62, 0, false);
    add(cg, new RoundedBoxGeometry(9.4, 2.6, 9.4, 2, 0.6), 'fonte', 0, 9.6, 0);
    for (let i = 0; i < 4; i++) add(cg, new RoundedBoxGeometry(9.6, 0.22, 9.6, 1, 0.08), 'fonte', 0, 11.1 + i * 0.42, 0, false);
    for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2 + Math.PI / 4; boulon(cg, Math.cos(an) * 3.9, 12.8, Math.sin(an) * 3.9, 'y', 1, 0.5, 'acier'); }
  }
  // volant à rayons (3110805) et arbre
  add(g, cylAx(1.4, 12, 'z', 16), 'acier', BX, BY, -14.5, false);
  const R = 10;
  const jante = add(g, new THREE.TorusGeometry(R - 0.9, 1.1, 12, 64), 'fonte', BX, BY, ZG); jante.scale.set(1, 1, 1.4);
  add(g, cylAx(2.6, 3.4, 'z', 32), 'fonte', BX, BY, ZG);
  for (let k = 0; k < 6; k++) { const s = add(g, box(1.3, R * 2 - 2.5, 0.9, 0.2), 'fonte', BX, BY, ZG); s.rotation.z = k * Math.PI / 6; }
  for (const dz of [-0.9, 0, 0.9]) add(g, new THREE.TorusGeometry(R - 0.05, 0.28, 6, 64), 'creux', BX, BY, ZG + dz, false);
  // courroies 3V entre poulie et volant
  for (const dz of [-0.9, 0, 0.9]) {
    const L = MX - BX;
    for (const s of [-1, 1]) {
      const yA = BY + s * R, yB = MY + s * 4.2;
      const b = add(g, box(Math.hypot(L, yB - yA), 0.55, 0.6, 0.1), 'courroie', (BX + MX) / 2, (yA + yB) / 2, ZG + dz, false);
      b.rotation.z = Math.atan2(yB - yA, L);
    }
  }
  g.traverse(o => { if (o.isMesh) o.userData.partId = 'booster'; });
}

// =====================================================
// 8. GARDE MOTEUR / COMPRESSEUR (5000079 MOTOR/COMPRESSOR GUARD)
// =====================================================
{
  const g = part('garde', {
    titre: 'Garde-courroie moteur / compresseur', num: '5000079', plan: 'F05 rep. 7',
    mat: 'Tôle peinte noire, disque gris devant le volant', poids: '', fidele: true,
    note: 'Garde noir allongé à bouts arrondis avec le disque gris devant le volant (F03, F05). Longueur et hauteur mesurées sur la vue de côté F03 (≈ 1090 x 650 mm).'
  }, [0, 0, -24]);
  const s = new THREE.Shape();
  const xa = BX - 12.5, xb = MX + 5.5;
  s.moveTo(xa + 12, 0.6); s.lineTo(xb - 6, 0.6);
  s.quadraticCurveTo(xb, 0.6, xb, 6.6); s.lineTo(xb, MY + 5);
  s.quadraticCurveTo(xb, MY + 9.5, xb - 6, MY + 10.5);
  s.lineTo(BX + 4, BY + 12.5);
  s.quadraticCurveTo(xa, BY + 13.5, xa, BY);
  s.quadraticCurveTo(xa, 0.6, xa + 12, 0.6);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 2, curveSegments: 28 });
  add(g, geo, 'noirPeint', 0, 0, ZG - 3.4);
  // disque gris devant le volant (F03, F05)
  const d = add(g, cylAx(8.5, 0.5, 'z', 64), 'gris', BX, BY, ZG - 3.85);
  add(g, new THREE.TorusGeometry(8.5, 0.3, 8, 64), 'gris', BX, BY, ZG - 4.1);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; boulon(g, BX + Math.cos(a) * 7.4, BY + Math.sin(a) * 7.4, ZG - 4.1, 'z', -1, 0.38); }
  for (const [bx, by] of [[xa + 2, 3], [xb - 2, 3], [xb - 1.5, MY + 4], [BX + 2, BY + 12.2], [-2, 1.4], [-2, MY + 10.8]]) boulon(g, bx, by, ZG - 3.8, 'z', -1, 0.42);
  // supports soudés au plancher
  for (const x of [BX - 6, MX + 2]) add(g, box(3, 0.4, 5, 0.08), 'noirPeint', x, 0.6, ZG - 1);
}

// =====================================================
// 9. RÉSERVOIR D'AIR (3141029 AIR RECEIVER) + SOUPAPE (3118885) + VANNES
// =====================================================
const RX0 = -38, RX1 = -21, RY = 17.5, RZ = 14, RR = 8.25;
{
  const g = part('reservoir', {
    titre: 'Réservoir d\'air (receiver)', num: '3141029 + soupape 3118885', plan: 'F05 rep. 9 et 10',
    mat: 'Réservoir sous pression, peint rouge', poids: '', fidele: false,
    note: 'Réservoir horizontal rouge à fonds bombés, à l\'arrière du bloc (F03, F05), avec soupape de sûreté en laiton, purge et manomètre. Diamètre ≈ 420 mm mesuré sur la vue de bout F03.'
  }, [-18, 6, 0]);
  add(g, cylAx(RR, RX1 - RX0, 'x', 48), 'rouge.haut', (RX0 + RX1) / 2, RY, RZ);
  for (const [x, s] of [[RX0, -1], [RX1, 1]]) {
    const dome = add(g, new THREE.SphereGeometry(RR, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), 'rouge.haut', x, RY, RZ);
    dome.rotation.z = -s * Math.PI / 2; dome.scale.set(1, 0.5, 1);
    const t = add(g, new THREE.TorusGeometry(RR + 0.04, 0.18, 6, 48), 'rouge', x + s * 0.2, RY, RZ); t.rotation.y = Math.PI / 2;
  }
  // berceaux
  for (const x of [RX0 + 3.5, RX1 - 3.5]) {
    berceau(g, x, 0.38, RY, RZ, RR, 12);
    for (const dz of [-5, 5]) boulon(g, x + 1.1, 0.83, RZ + dz, 'y', 1, 0.45);
  }
  // soupape de sûreté (laiton, anneau), purge, manomètre
  const sx = RX0 + 6;
  add(g, cyl(0.7, 2.2, 16), 'laiton', sx, RY + RR + 1.0, RZ);
  add(g, cyl(0.45, 1.6, 12), 'laiton', sx, RY + RR + 2.8, RZ);
  add(g, new THREE.TorusGeometry(0.55, 0.12, 6, 16), 'laiton', sx, RY + RR + 3.9, RZ);
  add(g, cyl(0.5, 2.0, 12), 'laiton', RX0 + 9, RY - RR - 0.4, RZ + 2);
  add(g, box(1.6, 0.3, 0.3, 0.05), 'rougeVif', RX0 + 9.1, RY - RR - 1.1, RZ + 2);
  add(g, cyl(0.35, 2, 10), 'zinc', RX0 + 13, RY + RR + 1, RZ);
  add(g, cylAx(1.9, 1.0, 'x', 32), 'chrome', RX0 + 13, RY + RR + 3, RZ, false);
  const f = add(g, new THREE.CircleGeometry(1.65, 40), 'cadran', RX0 + 13 - 0.52, RY + RR + 3, RZ, true); f.rotation.y = -Math.PI / 2; f.castShadow = false;
  const v = add(g, new THREE.CircleGeometry(1.7, 40), 'verre', RX0 + 13 - 0.56, RY + RR + 3, RZ, true); v.rotation.y = -Math.PI / 2; v.castShadow = false;
}
{
  const g = part('vannes', {
    titre: 'Vannes haute pression 1 po et 2 po', num: '3110813-1 (1 po) · 3302310 (2 po)', plan: 'F05 rep. 11 et 20',
    mat: 'Vannes à bille haute pression, poignée rouge', poids: '', fidele: false,
    note: 'Vanne de 2 po à la sortie d\'air vers la foreuse (bout arrière) et vanne de 1 po sur le réservoir. Raccord à griffes au bout de la sortie. Emplacement d\'après F03/F05, à confirmer.'
  }, [-14, 0, 0]);
  // sortie 2 po : réservoir -> bout arrière
  // (hors-tout arrière : 1274,6 mm derrière l'essieu, F03)
  add(g, pipeGeo([[RX0 - 3, RY, RZ], [XR - 0.9, RY, RZ]], 1.25, 2), 'galva');
  const xv = XR - 2.5;
  add(g, box(3.2, 3.2, 3.2, 0.4), 'laiton', xv, RY, RZ, false);
  for (const dx of [-1.9, 1.9]) add(g, hexGeo(3.2, 0.8, 'x'), 'laiton', xv + dx, RY, RZ);
  add(g, box(0.6, 0.4, 7, 0.1), 'rougeVif', xv, RY + 2.3, RZ + 2.6, false);
  add(g, cylAx(1.35, 1.6, 'x', 20), 'galva', XR - 5.2, RY, RZ, false);
  // raccord à griffes 2 po
  add(g, cylAx(2.1, 1.6, 'x', 24), 'acier', XR - 6.4, RY, RZ);
  for (const s of [-1, 1]) add(g, box(1.2, 1.2, 1.4, 0.2), 'acier', XR - 6.6, RY + s * 2.2, RZ);
  // vanne 1 po sur le réservoir (purge/service)
  add(g, cyl(0.6, 3, 14), 'galva', RX1 - 4, RY + RR + 1.2, RZ - 3);
  add(g, box(2, 2, 2, 0.3), 'laiton', RX1 - 4, RY + RR + 3.4, RZ - 3, false);
  add(g, box(4.5, 0.35, 0.5, 0.1), 'rougeVif', RX1 - 2.2, RY + RR + 4.6, RZ - 3, false);
}

// =====================================================
// 10. ADMISSION DU BOOSTER (5000020) + FILTRES + BOYAUX TRESSÉS (3446026, 3446039)
// =====================================================
{
  const g = part('admission', {
    titre: 'Admission du booster et filtres', num: '5000020 (admission)', plan: 'F05 rep. 1 · F03 (filtres)',
    mat: 'Cylindre noir à bout conique, filtres à tête rouge', poids: '', fidele: false,
    note: 'Long cylindre noir à bout conique au-dessus du bloc (F05 rep. 1) qui reçoit l\'air du réseau à 90 psi, et deux filtres verticaux à tête rouge sur la lisse du haut (vue de côté F03). Diamètres et emplacements mesurés à l\'échelle.'
  }, [0, 14, 0]);
  const Y = 32, Z = 4;
  add(g, cylAx(3.3, 30, 'x', 40), 'noirPeint', 6, Y, Z);
  add(g, new THREE.CylinderGeometry(1.4, 3.3, 6, 40).rotateZ(Math.PI / 2), 'noirPeint', 6 - 18, Y, Z);
  for (const x of [-8.6, 20.6]) { const t = add(g, new THREE.TorusGeometry(3.35, 0.22, 6, 40), 'noirPeint', x, Y, Z); t.rotation.y = Math.PI / 2; }
  // colliers sur les traverses
  add(g, box(1.2, 4.5, 8, 0.15), 'acier', 4, 28.8, Z);
  // entrée du réseau de la mine (raccord à griffes 2 po) au bout arrière, au-dessus de la sortie, puis vers les filtres
  // (emplacement estimé : le schéma d'air F08 n'est pas encore copié)
  const fz = -ZS + 6;
  add(g, pipeGeo([[XR - 2.8, 39, -10], [0, 39, -10], [0, 39, fz], [4.8, 39, fz]], 0.9, 2.5), 'galva');
  add(g, cylAx(2.1, 1.6, 'x', 24), 'acier', XR - 3.6, 39, -10);
  for (const s of [-1, 1]) add(g, box(1.2, 1.2, 1.4, 0.2), 'acier', XR - 3.8, 39 + s * 2.2, -10);
  // deux filtres verticaux à tête rouge (F03)
  for (const fx of [12.5, 7]) {
    add(g, box(4.4, 3.2, 4.4, 0.4), 'rouge', fx, 39, fz);
    add(g, cyl(1.9, 11, 28), 'gris', fx, 31.9, fz);
    add(g, cyl(1.5, 1.1, 20), 'gris', fx, 25.9, fz);
    add(g, cyl(0.35, 1.2, 10), 'laiton', fx, 24.9, fz);
    add(g, cylAx(0.9, 4, 'x', 14), 'galva', fx, 39, fz, false);
  }
  // filtres -> bout de l'admission
  add(g, pipeGeo([[14.8, 39, fz], [24, 39, fz], [24, Y, Z], [20.8, Y, Z]], 0.9, 2.5), 'galva');
  add(g, pipeGeo([[9.2, 39, fz], [10.3, 39, fz]], 0.9, 0.5), 'galva');
  add(g, box(10, 6, 0.4, 0.08), 'rouge', 9.75, 39, -ZS + 3.6);
  // boyau tressé 2 po x 20 po (3446026) : admission -> culasse
  tresse(g, [[-15.4, Y, Z], [-17.5, Y - 2.5, Z - 1], [-12, 27.5, -1], [BX + 5.4, 25.2, -2]], 1.4);
  // boyaux tressés 3/4 (3446039) : culasse -> réservoir
  tresse(g, [[BX - 5.2, 25.3, -2], [BX - 9, 27, 2], [RX1 - 1, RY + RR + 4, RZ], [RX1 - 3, RY + RR + 0.5, RZ]], 0.85);
}

// =====================================================
// 11. BLOC DE DISTRIBUTION (3113075 SPLIT BLOCK) + RÉGULATEUR D'EAU (3110860)
// =====================================================
{
  const g = part('distribution', {
    titre: 'Bloc de distribution et régulateur d\'eau', num: '3113075 · 3110860', plan: 'F05 rep. 18 et 19 · F03',
    mat: 'Bloc rouge à orifices, régulateur en laiton', poids: '', fidele: false,
    note: 'Bloc rouge percé d\'orifices en haut à l\'arrière (vue de côté F03) et régulateur de pression d\'eau. Rôle et raccordement exacts au schéma d\'air F08 (pas encore copié).'
  }, [-10, 10, -10]);
  const x = -33, y = 38, z = -ZS + 4.5;
  add(g, box(12, 8, 4, 0.3), 'rouge', x, y, z);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    add(g, cylAx(0.9, 0.6, 'z', 20), 'gris', x - 4 + i * 4, y - 2 + j * 4, z + 2.2, false);
    add(g, cylAx(0.45, 0.7, 'z', 14), 'creux', x - 4 + i * 4, y - 2 + j * 4, z + 2.3, false);
  }
  add(g, box(14, 10, 0.4, 0.08), 'rouge', x, y, z - 2.3);
  for (const [dx, dy] of [[-6, 4], [6, 4], [-6, -4], [6, -4]]) boulon(g, x + dx, y + dy, z - 2.0, 'z', 1, 0.38);
  // régulateur d'eau : corps laiton, cloche, manomètre
  const rx = -24, ry = 38;
  add(g, box(2.6, 2.6, 2.6, 0.4), 'laiton', rx, ry, z);
  add(g, cyl(1.5, 3.4, 24), 'laiton', rx, ry + 2.8, z);
  add(g, cyl(0.4, 1.4, 10), 'laiton', rx, ry + 5.1, z);
  add(g, cylAx(1.4, 0.8, 'z', 32), 'chrome', rx + 2.6, ry, z + 1.2, false);
  const f = add(g, new THREE.CircleGeometry(1.2, 32), 'cadran', rx + 2.6, ry, z + 1.62, true); f.castShadow = false;
  add(g, pipeGeo([[rx - 1.3, ry, z], [x + 6, ry, z]], 0.5, 1), 'galva');
  tresse(g, [[x, y - 4.2, z + 1], [x, y - 10, z + 6], [RX1 + 1, RY + 3, RZ - 9], [RX1 + 2.5, RY, RZ - 6.5]], 0.85);
}

// =====================================================
// 12. EXTINCTEUR (2001207)
// =====================================================
{
  const g = part('extincteur', {
    titre: 'Extincteur', num: '2001207', plan: 'F05 rep. 21',
    mat: 'Extincteur à poudre ABC', poids: '', fidele: true,
    note: 'Fixé debout sur le plancher près du moteur (F05).'
  }, [0, 0, 16]);
  const x = 30.5, z = ZS - 6;
  add(g, cyl(2.3, 15, 32), 'rougeVif', x, 8.3, z);
  add(g, new THREE.SphereGeometry(2.3, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), 'rougeVif', x, 15.8, z);
  add(g, cyl(0.6, 1.6, 14), 'chrome', x, 18.6, z);
  add(g, box(3.6, 0.5, 1, 0.15), 'noir', x + 0.8, 19.5, z);
  add(g, pipeGeo([[x, 18.4, z + 0.6], [x + 1.5, 17, z + 2.4], [x + 1.5, 9, z + 2.5]], 0.32, 1.5, 8), 'caoutchouc');
  add(g, box(5.4, 0.6, 5.4, 0.1), 'acier', x, 0.7, z);
  add(g, box(1, 14, 0.4, 0.1), 'acier', x, 8, z + 2.6);
}

// =====================================================
// 13. ESSIEU (5000205) + MOYEUX (35270204-2) + PNEUS (5002608)
// =====================================================
const AXLE_Y = GROUND_Y + 11.75, WHEEL_R = 11.75, WHEEL_Z = 23.5;
// pneu : profil tourné + crampons
function pneuGeo(R, W) {
  const pts = [];
  const ri = R - 4.2, hw = W / 2;
  const prof = [[ri, -hw * 0.82], [ri + 0.6, -hw * 0.95], [R - 2.2, -hw], [R - 0.9, -hw * 0.92], [R - 0.15, -hw * 0.72], [R, -hw * 0.4], [R, hw * 0.4], [R - 0.15, hw * 0.72], [R - 0.9, hw * 0.92], [R - 2.2, hw], [ri + 0.6, hw * 0.95], [ri, hw * 0.82]];
  prof.forEach(([r, y]) => pts.push(new THREE.Vector2(r, y)));
  const g = new THREE.LatheGeometry(pts, 64);
  g.rotateX(Math.PI / 2);
  const lugs = [];
  const n = 28;
  for (let k = 0; k < n; k++) for (const side of [-1, 1]) {
    const a = (k + (side > 0 ? 0.5 : 0)) / n * Math.PI * 2;
    const l = new RoundedBoxGeometry(1.4, 0.65, hw * 0.78, 1, 0.2);
    l.rotateY(side * 0.45);
    l.translate(0, R - 0.05, side * hw * 0.42);
    l.rotateZ(a);
    lugs.push(l.toNonIndexed());
  }
  return mergeGeometries([g.toNonIndexed(), ...lugs]);
}
{
  const g = part('essieu', {
    titre: 'Essieu, moyeux et pneus', num: '5000205 · 35270204-2 · 5002608 (x2)', plan: 'F04 rep. 5, 6 et 7',
    mat: 'Essieu simple, jantes rouges, pneus pleins', poids: '', fidele: true,
    note: 'Un seul essieu à 2653 mm du bout du timon et 1275 mm du bout arrière ; voie 1463 mm (F03). Roues sous le plancher, de chaque côté du caisson bas. Diamètre ≈ 600 mm mesuré à l\'échelle.'
  }, [0, -14, 0]);
  add(g, box(4, 4, 2 * WHEEL_Z - 6, 0.25), 'rouge', AXLE_X, AXLE_Y, 0);
  for (const z of [-BELLY_Z + 2, BELLY_Z - 2]) add(g, box(5, BELLY_Y - AXLE_Y - 2, 4, 0.2), 'rouge', AXLE_X, (BELLY_Y + AXLE_Y + 2) / 2, z);
  const tire = pneuGeo(WHEEL_R, 8.5);
  for (const sz of [-1, 1]) {
    const z = sz * WHEEL_Z;
    add(g, tire, 'pneu.bas', AXLE_X, AXLE_Y, z);
    add(g, cylAx(7.6, 7.4, 'z', 48), 'rouge', AXLE_X, AXLE_Y, z);
    for (const e of [-3.7, 3.7]) add(g, new THREE.TorusGeometry(7.7, 0.35, 8, 48), 'rouge', AXLE_X, AXLE_Y, z + e);
    add(g, cylAx(6.0, 0.6, 'z', 40), 'rouge', AXLE_X, AXLE_Y, z + sz * 3.4);
    add(g, cylAx(2.2, 2.2, 'z', 24), 'zinc', AXLE_X, AXLE_Y, z + sz * 3.9);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; add(g, hexGeo(0.9, 0.7, 'z'), 'acier', AXLE_X + Math.cos(a) * 3.4, AXLE_Y + Math.sin(a) * 3.4, z + sz * 3.75); }
  }
}

// =====================================================
// 14. TIMON (5000087 TONG) + ŒIL (0100100 DRAWBAR EYE)
// =====================================================
{
  const g = part('timon', {
    titre: 'Timon et œil d\'attelage', num: 'Tong 5000087 · œil 0100100', plan: 'F04 rep. 8 et 9',
    mat: 'Tube carré, peint rouge', poids: '', fidele: true,
    note: 'Timon droit glissé dans le fourreau sous le caisson, œil boulonné au bout : 3928 mm hors-tout (F03).'
  }, [16, 0, 0]);
  const y = -6.25, x0 = XF - 20, x1 = 92;   // œil à 2653 mm de l'essieu (F03)
  add(g, box(x1 - x0, 4, 4, 0.3), 'rouge', (x0 + x1) / 2, y, 0);
  add(g, box(1, 6, 6, 0.15), 'rouge', x1 + 0.5, y, 0);
  add(g, box(1, 6, 6, 0.15), 'acier', x1 + 1.5, y, 0);
  for (const [dy, dz] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) boulon(g, x1 + 2, y + dy, dz, 'x', 1, 0.45);
  const eye = add(g, new THREE.TorusGeometry(2.4, 0.95, 14, 36), 'acier', x1 + 6.3, y, 0, false); eye.rotation.x = Math.PI / 2;
  add(g, box(3, 2, 3, 0.2), 'acier', x1 + 3.1, y, 0);
  // goupille de retenue dans le fourreau
  add(g, cylAx(0.5, 8, 'z', 12), 'zinc', XF - 6, y, 0, false);
  add(g, new THREE.TorusGeometry(0.9, 0.15, 6, 16), 'zinc', XF - 6, y, 4.2);
}

// =====================================================
// 15. CALES DE ROUE (5000189 RUBBER WEDGE x2)
// =====================================================
{
  const g = part('cales', {
    titre: 'Cales de roue en caoutchouc', num: '5000189 (x2)', plan: 'F04 rep. 10',
    mat: 'Caoutchouc', poids: '', fidele: true,
    note: 'Deux cales en caoutchouc (F04), placées devant et derrière une roue : remorque stationnée.'
  }, [0, 0, 10]);
  for (const s of [-1, 1]) {
    const c = add(g, extrudeXY([[0, 0], [7, 0], [7, 0.8], [0.6, 5.5], [0, 5.5]], 6, [], 0.2), 'caoutchouc', 0, GROUND_Y, 0);
    c.rotation.y = s > 0 ? Math.PI : 0;
    c.position.set(AXLE_X + s * 10, GROUND_Y, s > 0 ? WHEEL_Z + 3 : WHEEL_Z - 3);
  }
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
dimLine([XR - 7, GROUND_Y + 0.2, ZS + 10], [101.65, GROUND_Y + 0.2, ZS + 10], '3928 mm (hors-tout)', [0, 0, 12]);
dimLine([XR - 7, GROUND_Y + 0.2, -ZS], [XR - 7, GROUND_Y + 0.2, ZS], '1541 mm', [-14, 0, 0]);
dimLine([XR - 4, GROUND_Y, -ZS - 2], [XR - 4, H + 0.3, -ZS - 2], '2018 mm', [-12, 0, 0]);
dimLine([AXLE_X, GROUND_Y + 0.2, -ZS - 10], [101.65, GROUND_Y + 0.2, -ZS - 10], '2653 mm', [0, 0, -10]);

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
    <div class="badge ${d.fidele ? 'ok' : 'approx'}">${d.fidele ? 'D\'après le manuel' : 'Forme simplifiée'}</div>
    <h3>${d.titre}</h3>
    <dl><dt>N° de pièce</dt><dd>${d.num}</dd>
    ${d.mat ? `<dt>Matériel</dt><dd>${d.mat}</dd>` : ''}
    ${d.poids ? `<dt>Poids</dt><dd>${d.poids}</dd>` : ''}
    <dt>Page du manuel</dt><dd class="mono">${d.plan}</dd></dl>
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

const toggles = { toit: ['toit'], roues: ['essieu', 'timon', 'cales'] };
document.querySelectorAll('[data-toggle]').forEach(btn => {
  btn.addEventListener('click', () => {
    const k = btn.dataset.toggle; const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', on);
    if (k === 'cotes') dims.visible = on;
    else if (k === 'transparent') PARTS.filter(g => ['cadre', 'toit', 'garde', 'commande'].includes(g.name)).forEach(g => g.traverse(o => {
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
  iso: [[-190, 105, -215], [10, 10, 0]],
  cote: [[10, 14, -340], [10, 14, 0]],
  avant: [[330, 30, 0], [20, 14, 0]],
  dessus: [[10, 380, 0.1], [10, 0, 0]],
  operateur: [[-70, 40, -130], [-5, 16, -15]],
  detail: [[-25, 48, -100], [-8, 18, -5]],
  roue: [[-40, -5, 110], [-3, -12, 25]],
  photo: [[-110, 30, 70], [-30, 18, 10]],
};
let tween = null;
function tweenTo(target, pos, ms = 700) {
  tween = { t0: performance.now(), ms, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: pos, toT: target };
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
  const [p, t] = VIEWS[b.dataset.view]; tweenTo(new THREE.Vector3(...t), new THREE.Vector3(...p));
}));

// ---------- Export GLB (mètres, Y en haut, origine au sol : même repère que r55.glb du jeu) ----------
async function exportGLB(maxTextureSize = 1024) {
  const t = explodeT; explodeT = 0; applyExplode();
  if (selected) select(null);
  const vis = PARTS.map(g => g.visible); PARTS.forEach(g => (g.visible = true));
  // textures en JPEG (sauf celles qui ont de la transparence) : GLB plus léger pour Unreal et le jeu
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) {
      const t = m[k]; if (t && !m.transparent && !m.alphaTest) t.userData.mimeType = 'image/jpeg';
    }
  });
  root.scale.setScalar(0.0254); root.position.set(0, -GROUND_Y * 0.0254, 0);
  root.updateMatrixWorld(true);
  const glb = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true, maxTextureSize });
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
  a.download = 'SM_Surcompresseur_R55_Booster.glb'; a.click();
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
