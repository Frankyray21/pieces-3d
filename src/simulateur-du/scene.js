// Scène du simulateur : galerie de mine (roc gris, boue au sol, treillis et boulons à plaque), éclairage de
// mine (lampes de galerie, projecteurs de la foreuse), caméra orbitale avec des vues d'opérateur.
// Tout est généré : aucune texture téléchargée.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Galerie : le long de X ; sol à y = 0 ; toit à 4,0 m (la DU311 dressée fait 3,95 m, l'élinde supérieure
// touche le toit vers 0,45 m de sortie) ; largeur 5,6 m. Voir HORS_PROFIL pour le relevage du mât.
export const GALERIE = { x0: -30, x1: 26, demiLargeur: 2.8, toit: 4.0 };
// Hors-profil du toit (roc irrégulier) toléré au relevage du mât : avance sortie au maximum, le haut du mât
// passe à 4,19 m vers 30° ; avance rentrée, il monte à 4,56 m et touche le roc.
export const HORS_PROFIL = 0.25;

// Bruit de valeur lissé (déterministe).
function bruit2(seed = 1) {
  const p = new Uint8Array(512);
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const g = Array.from({ length: 256 }, () => r());
  for (let i = 0; i < 512; i++) p[i] = Math.floor(r() * 256);
  const f = (t) => t * t * (3 - 2 * t);
  const v = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = f(x - xi), yf = f(y - yi);
    const h = (i, j) => g[p[(p[(xi + i) & 255] + yi + j) & 255]];
    return (h(0, 0) * (1 - xf) + h(1, 0) * xf) * (1 - yf) + (h(0, 1) * (1 - xf) + h(1, 1) * xf) * yf;
  };
  return (x, y, oct = 4) => { let s = 0, amp = 1, fr = 1, n = 0; for (let o = 0; o < oct; o++) { s += amp * v(x * fr, y * fr); n += amp; amp *= 0.5; fr *= 2.03; } return s / n; };
}

/** Texture de canvas répétée. */
function texture(w, h, dessin, { srgb = true, rep = [1, 1] } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(...rep);
  tx.anisotropy = 8;
  if (srgb) tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

/** Image de bruit (couleur ou rugosité) d'après une fonction (u, v) → [r, g, b]. */
function image(ctx, w, h, fn) {
  const d = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b] = fn(x / w, y / h);
    const i = (y * w + x) * 4;
    d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = 255;
  }
  ctx.putImageData(d, 0, 0);
}

/** Galerie : parois et toit de roc déformés, sol de boue grise, treillis et boulons. */
function creerGalerie() {
  const G = GALERIE;
  const grp = new THREE.Group();
  grp.name = 'galerie';
  const n = bruit2(7);
  const nb = bruit2(19);

  // Roc : gris bleuté, veines rouille et taches d'humidité ; tuilable (bruit périodique approché par miroir)
  const roc = texture(512, 512, (ctx, w, h) => image(ctx, w, h, (u, v) => {
    const a = n(u * 9, v * 9, 5), b = nb(u * 3, v * 3, 3), c = n(u * 40 + 3, v * 40, 2);
    let g = 70 + a * 70 + c * 25;
    const rouille = Math.max(0, b - 0.62) * 3;
    const humide = Math.max(0, 0.38 - nb(u * 5 + 9, v * 5, 3)) * 2.2;
    g *= 1 - humide * 0.45;
    return [g + rouille * 40, g + rouille * 12, g + 6 - rouille * 10];
  }), { rep: [8, 1.4] });
  const rocRug = texture(256, 256, (ctx, w, h) => image(ctx, w, h, (u, v) => { const k = 150 + n(u * 20, v * 20, 3) * 100; return [k, k, k]; }), { srgb: false, rep: [8, 1.4] });
  const matRoc = new THREE.MeshStandardMaterial({ map: roc, roughnessMap: rocRug, roughness: 1, metalness: 0, side: THREE.DoubleSide });

  // Coupe de la galerie : parois légèrement bombées, toit en voûte surbaissée, maillage déformé au bruit.
  const L = G.x1 - G.x0, nx = 140, ns = 48;
  const geo = new THREE.BufferGeometry();
  const pos = [], uv = [], idx = [];
  const W = G.demiLargeur, H = G.toit;
  // Profil (s ∈ [0,1]) : paroi gauche (z = -W) de bas en haut, voûte, paroi droite de haut en bas.
  const profil = (s) => {
    if (s < 0.3) { const k = s / 0.3; return [-W - 0.12 * Math.sin(k * Math.PI), k * (H - 0.35)]; }
    if (s > 0.7) { const k = (1 - s) / 0.3; return [W + 0.12 * Math.sin(k * Math.PI), k * (H - 0.35)]; }
    const k = (s - 0.3) / 0.4, a = Math.PI * (1 - k);
    return [W * Math.cos(a), H - 0.35 + 0.35 * Math.sin(a)];
  };
  for (let i = 0; i <= nx; i++) {
    const x = G.x0 + (i / nx) * L;
    for (let j = 0; j <= ns; j++) {
      const s = j / ns;
      const [z, y] = profil(s);
      // normale vers l'intérieur approchée : vers l'axe de la galerie
      const cz = -z, cy = (H * 0.5) - y;
      const ln = Math.hypot(cz, cy) || 1;
      const amp = (y < 0.15 ? 0.05 : 0.22) * (0.6 + 0.4 * Math.min(1, y));
      const d = (n(x * 0.45, s * 9, 4) - 0.5) * 2 * amp + (nb(x * 1.7, s * 30, 2) - 0.5) * 0.06;
      pos.push(x, Math.max(0, y + (cy / ln) * d), z + (cz / ln) * d);
      uv.push((x - G.x0) / 7, s * 2.2);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ns; j++) {
    const a = i * (ns + 1) + j, b = a + ns + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const parois = new THREE.Mesh(geo, matRoc);
  parois.name = 'parois et toit';
  grp.add(parois);

  // Fonds de galerie (bouts), même roc.
  for (const x of [G.x0, G.x1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2 * W + 0.6, H + 0.3, 20, 20), matRoc);
    f.position.set(x, H / 2, 0);
    f.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    const p = f.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, (n(p.getX(k) * 0.7 + x, p.getY(k) * 0.7, 3) - 0.5) * 0.6);
    f.geometry.computeVertexNormals();
    grp.add(f);
  }

  // Sol : boue grise et roc concassé, ornières, flaques luisantes.
  const sol = texture(1024, 512, (ctx, w, h) => image(ctx, w, h, (u, v) => {
    const a = n(u * 24, v * 12, 5), c = nb(u * 90, v * 45, 2);
    const orniere = Math.exp(-(((v - 0.3) * 9) ** 2)) + Math.exp(-(((v - 0.7) * 9) ** 2));
    let g = 72 + a * 55 + c * 30 - orniere * 14;
    const flaque = Math.max(0, nb(u * 6 + 4, v * 3, 3) - 0.63) * 5;
    g *= 1 - Math.min(0.5, flaque * 0.4);
    return [g * 0.98, g * 0.96, g * 0.92];
  }), { rep: [6, 1] });
  const solRug = texture(512, 256, (ctx, w, h) => image(ctx, w, h, (u, v) => {
    const flaque = Math.max(0, nb(u * 6 + 4, v * 3, 3) - 0.63) * 5;
    const k = Math.max(30, 235 - flaque * 260 - n(u * 50, v * 25, 2) * 30);
    return [k, k, k];
  }), { srgb: false, rep: [6, 1] });
  const gSol = new THREE.PlaneGeometry(L, 2 * W + 0.4, 160, 24);
  gSol.rotateX(-Math.PI / 2);
  gSol.translate((G.x0 + G.x1) / 2, 0, 0);
  const ps = gSol.attributes.position;
  for (let k = 0; k < ps.count; k++) {
    const x = ps.getX(k), z = ps.getZ(k);
    // bosses sous 2 cm au milieu (les roues et le mât restent au sol), plus de relief contre les parois
    const bord = Math.max(0, Math.abs(z) - (W - 0.6)) / 0.6;
    ps.setY(k, (n(x * 0.8, z * 0.8, 3) - 0.5) * (0.02 + bord * 0.18) + bord * 0.06);
  }
  gSol.computeVertexNormals();
  const matSol = new THREE.MeshStandardMaterial({ map: sol, roughnessMap: solRug, roughness: 1, metalness: 0 });
  const plancher = new THREE.Mesh(gSol, matSol);
  plancher.name = 'sol';
  grp.add(plancher);

  // Treillis métallique drapé au toit (lignes fines) et boulons à plaque.
  const acier = new THREE.MeshStandardMaterial({ color: 0x6d6a64, roughness: 0.7, metalness: 0.6 });
  const plaques = [];
  const boulon = new THREE.BoxGeometry(0.15, 0.012, 0.15);
  const tete = new THREE.CylinderGeometry(0.022, 0.022, 0.04, 8);
  for (let x = G.x0 + 1.2; x < G.x1 - 0.5; x += 1.25) {
    for (const s of [0.22, 0.36, 0.5, 0.64, 0.78]) {
      const [z, y] = profil(s);
      plaques.push({ x: x + (s * 7 % 1) * 0.3, y, z });
    }
  }
  const imP = new THREE.InstancedMesh(boulon, acier, plaques.length);
  const imT = new THREE.InstancedMesh(tete, acier, plaques.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  plaques.forEach((p, i) => {
    const nrm = new THREE.Vector3(0, H * 0.5 - p.y, -p.z).normalize();
    q.setFromUnitVectors(up, nrm);
    const o = new THREE.Vector3(p.x, p.y, p.z).addScaledVector(nrm, 0.12);
    m.compose(o, q, new THREE.Vector3(1, 1, 1));
    imP.setMatrixAt(i, m);
    m.compose(o.clone().addScaledVector(nrm, 0.025), q, new THREE.Vector3(1, 1, 1));
    imT.setMatrixAt(i, m);
  });
  grp.add(imP, imT);
  const treillis = texture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,118,110,0.95)';
    ctx.lineWidth = 3;
    for (let k = -w; k < 2 * w; k += 32) {
      ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(k + h, 0); ctx.lineTo(k, h); ctx.stroke();
    }
  }, { rep: [L / 0.8, 4] });
  const gT = geo.clone();
  const pt = gT.attributes.position;
  for (let k = 0; k < pt.count; k++) {
    const y = pt.getY(k), z = pt.getZ(k);
    const nrm = new THREE.Vector3(0, H * 0.5 - y, -z).normalize();
    pt.setXYZ(k, pt.getX(k), y + nrm.y * 0.1, z + nrm.z * 0.1);
  }
  const ut = gT.attributes.uv;
  for (let k = 0; k < ut.count; k++) ut.setXY(k, ut.getX(k) * 7 / L, ut.getY(k) / 2.2);
  const mailles = new THREE.Mesh(gT, new THREE.MeshStandardMaterial({ map: treillis, transparent: true, alphaTest: 0.4, roughness: 0.6, metalness: 0.7, side: THREE.DoubleSide, color: 0x9a978f }));
  // treillis seulement sur la partie haute : on coupe le bas par un attribut de hauteur
  mailles.material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <alphatest_fragment>', 'if (vH < 1.6) discard;\n#include <alphatest_fragment>');
  };
  grp.add(mailles);

  // Ventilation : conduite souple jaune au toit, côté gauche ; câble de lampes.
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, L - 1, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xa88f2a, roughness: 0.8, side: THREE.DoubleSide }));
  vent.rotation.z = Math.PI / 2;
  vent.position.set((G.x0 + G.x1) / 2, H - 0.7, -1.75);
  grp.add(vent);

  return { grp, parois, plancher };
}

/** Lampes de galerie : globes chauds au toit, côté droit, une lumière ponctuelle sur deux. */
function creerLampes(scene) {
  const G = GALERIE;
  const globe = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 2.2 });
  const geo = new THREE.SphereGeometry(0.07, 12, 8);
  for (let x = G.x0 + 3; x < G.x1; x += 8) {
    const g = new THREE.Mesh(geo, globe);
    g.position.set(x, G.toit - 0.35, 1.4);
    scene.add(g);
    const l = new THREE.PointLight(0xffd9a8, 14, 16, 1.6);
    l.position.copy(g.position).add(new THREE.Vector3(0, -0.12, 0));
    scene.add(l);
  }
}

/** Marquage du trou à forer : anneau de peinture orange au sol et piquet (repère de l'arpenteur). */
export function creerMarque() {
  const g = new THREE.Group();
  g.name = 'marque du trou';
  const peinture = new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0x7a2a00, emissiveIntensity: 0.25, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  const anneau = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 40), peinture);
  anneau.rotation.x = -Math.PI / 2;
  anneau.position.y = 0.012;
  const croix = [0, Math.PI / 2].map((a) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.04), peinture); b.rotation.set(-Math.PI / 2, 0, a); b.position.y = 0.013; return b; });
  g.add(anneau, ...croix);
  return g;
}

export function creerScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080a);
  scene.fog = new THREE.FogExp2(0x0b0c0e, 0.032);
  // Reflets doux (l'environnement de studio, très atténué : sous terre, presque tout vient des lampes)
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;

  scene.add(new THREE.HemisphereLight(0x8a8f99, 0x2a2622, 0.55));
  const { grp, plancher } = creerGalerie();
  scene.add(grp);
  creerLampes(scene);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 200);
  camera.position.set(-2, 2.2, 7);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 1.2;
  controls.maxDistance = 22;
  controls.target.set(0, 1.4, 0);

  // Caméra gardée dans la galerie (sous le toit, entre les parois).
  const garder = () => {
    const G = GALERIE;
    camera.position.y = Math.min(G.toit - 0.25, Math.max(0.3, camera.position.y));
    camera.position.z = Math.min(G.demiLargeur - 0.25, Math.max(-G.demiLargeur + 0.25, camera.position.z));
    camera.position.x = Math.min(G.x1 - 0.5, Math.max(G.x0 + 0.5, camera.position.x));
  };

  function taille() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', taille);
  taille();

  return { renderer, scene, camera, controls, garder, taille, plancher };
}
