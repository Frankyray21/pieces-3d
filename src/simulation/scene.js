// Scène commune des simulations : rendu, caméra fluide, éclairage de galerie de mine, décor (sol boueux, parois de
// roc, front de taille) et boucle d'animation.
//
// Rendu : tons ACES, environnement de studio très atténué (reflets de l'acier sans « ciel »), une lumière principale
// qui porte les ombres (ordinateur et tablette), un projecteur de travail, une lumière d'ambiance froide et du
// brouillard (poussière de la galerie). Le rapport de pixels descend tout seul si les images deviennent lentes.
// Caméra : orbite amortie (doigt ou souris), vues prédéfinies rejointes en douceur, mode « suivre » qui garde la tête
// de rotation au centre, léger tremblement quand le marteau frappe.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Appareil : téléphone ou tablette (écran tactile) ; petit écran ; nombre de cœurs. */
export function appareil() {
  const tactile = matchMedia('(pointer: coarse)').matches;
  const petit = Math.min(screen.width, screen.height) < 700;
  const coeurs = navigator.hardwareConcurrency || 4;
  const q = new URLSearchParams(location.search).get('qualite');
  let niveau = tactile ? (petit || coeurs <= 4 ? 'basse' : 'moyenne') : 'haute';
  if (['basse', 'moyenne', 'haute'].includes(q)) niveau = q;
  const R = {
    haute: { dpr: 1.75, ombres: true, carte: 2048, facettes: 1, particules: 900, aa: true },
    moyenne: { dpr: 1.5, ombres: true, carte: 1024, facettes: 0.5, particules: 500, aa: true },
    basse: { dpr: 1.25, ombres: false, carte: 512, facettes: 0.5, particules: 300, aa: false },
  }[niveau];
  return { niveau, tactile, ...R };
}

// ---------------------------------------------------------------- textures dessinées (aucun fichier à charger)

function bruitCanvas(w, h, dessin) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  return c;
}

/** Profil de la voûte : y = hauteur × sin(a)^PROFIL, z = demi-largeur × cos(a). */
export const PROFIL = 0.45;

/** Valeur de bruit lissé (somme d'octaves) sur une grille périodique. */
function champ(w, h, octaves = 5, graine = 1) {
  let s = graine * 9301 + 49297;
  const alea = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const out = new Float32Array(w * h);
  let amp = 1, tot = 0;
  for (let o = 0; o < octaves; o++) {
    const n = 4 << o, g = Array.from({ length: n * n }, alea);
    const v = (x, y) => g[((y % n) + n) % n * n + ((x % n) + n) % n];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = (x / w) * n, fy = (y / h) * n, ix = Math.floor(fx), iy = Math.floor(fy);
      let tx = fx - ix, ty = fy - iy;
      tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = v(ix, iy) + (v(ix + 1, iy) - v(ix, iy)) * tx, b = v(ix, iy + 1) + (v(ix + 1, iy + 1) - v(ix, iy + 1)) * tx;
      out[y * w + x] += (a + (b - a) * ty) * amp;
    }
    tot += amp; amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

/** Couleur, relief (carte de normales) et rugosité d'une surface : roc ou sol de boue. */
function texturesSurface(type, taille = 256) {
  const f = champ(taille, taille, 6, type === 'roc' ? 3 : 7);
  const g = champ(taille, taille, 3, type === 'roc' ? 11 : 5);
  const couleur = bruitCanvas(taille, taille, (x, w, h) => {
    const img = x.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const v = f[i], u = g[i];
      let r, gg, b;
      if (type === 'roc') {
        // roc gris foncé, veines plus claires, taches de rouille
        const veine = Math.max(0, 1 - Math.abs(v - 0.52) * 18) * 0.35;
        r = 38 + v * 46 + veine * 60 + u * 12; gg = 37 + v * 43 + veine * 58; b = 36 + v * 40 + veine * 55 - u * 5;
      } else {
        // boue grise humide et gravier : flaques plus sombres là où u est bas
        const flaque = u < 0.42 ? (0.42 - u) * 2.2 : 0;
        const gravier = v > 0.62 ? (v - 0.62) * 140 : 0;
        r = 62 + v * 30 + gravier * 0.8 - flaque * 34; gg = 59 + v * 28 + gravier * 0.8 - flaque * 32; b = 54 + v * 26 + gravier * 0.8 - flaque * 28;
      }
      img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  });
  const normales = bruitCanvas(taille, taille, (x, w, h) => {
    const img = x.createImageData(w, h);
    const H = (i, j) => f[((j + h) % h) * w + ((i + w) % w)];
    const k = type === 'roc' ? 7 : 3;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = (H(i + 1, j) - H(i - 1, j)) * k, dy = (H(i, j + 1) - H(i, j - 1)) * k;
      const n = new THREE.Vector3(-dx, -dy, 1).normalize();
      const o = (j * w + i) * 4;
      img.data[o] = (n.x * 0.5 + 0.5) * 255; img.data[o + 1] = (n.y * 0.5 + 0.5) * 255; img.data[o + 2] = (n.z * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  });
  const rugosite = bruitCanvas(taille, taille, (x, w, h) => {
    const img = x.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      // la boue humide (flaques) brille, le roc sec est mat
      const v = type === 'roc' ? 0.82 + f[i] * 0.18 : (g[i] < 0.42 ? 0.18 + g[i] * 0.6 : 0.85 + f[i] * 0.15);
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = Math.min(255, v * 255); img.data[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  });
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: tex(couleur, true), normalMap: tex(normales), roughnessMap: tex(rugosite) };
}

/** Matériau de roc ou de boue ; repeat : répétitions de la texture. */
export function materiauSurface(type, repeat = [4, 4]) {
  const t = texturesSurface(type);
  for (const x of Object.values(t)) x.repeat.set(...repeat);
  return new THREE.MeshStandardMaterial({ ...t, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(1.2, 1.2) });
}

/**
 * Galerie de mine autour de la machine : sol de boue, deux parois et un toit voûté en roc (sommets déplacés pour un
 * profil irrégulier), éventuellement un front de taille (paroi au bout, plan YZ à x = front).
 * largeur, hauteur, longueur : dimensions (m), x0 : début de la galerie.
 */
export function creerGalerie({ largeur = 6, hauteur = 4.2, longueur = 16, x0 = -8, front = null, collet = null, qualite }) {
  const g = new THREE.Group();
  g.name = 'galerie';
  const boue = materiauSurface('boue', [longueur / 3, largeur / 3]);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(longueur, largeur, 1, 1), boue);
  sol.rotation.x = -Math.PI / 2;
  sol.position.set(x0 + longueur / 2, 0, 0);
  sol.receiveShadow = true;
  g.add(sol);

  // Voûte : demi-ellipse extrudée le long de X, parois verticales jusqu'au sol, relief aléatoire.
  const roc = materiauSurface('roc', [longueur / 2.5, 3]);
  roc.side = THREE.DoubleSide;
  const segL = qualite.niveau === 'basse' ? 24 : 48, segA = qualite.niveau === 'basse' ? 18 : 36;
  const voute = new THREE.CylinderGeometry(1, 1, longueur, segA, segL, true, 0, Math.PI * 2);
  const p = voute.attributes.position;
  const f = champ(64, 64, 4, 21);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x); // angle autour de l'axe (Y de la géométrie = X de la galerie)
    const ui = Math.min(63, Math.max(0, Math.round((((a / (Math.PI * 2)) + 1) % 1) * 63))), vi = Math.min(63, Math.max(0, Math.round((v.y / longueur + 0.5) * 63)));
    const rel = (f[vi * 64 + ui] - 0.5) * 0.5;
    // profil : parois presque droites, toit voûté ; la moitié basse est écrasée sous le sol
    // parois presque verticales en bas, voûte en haut (puissance < 1 sur le sinus)
    const y = Math.sin(a) >= 0 ? Math.pow(Math.sin(a), PROFIL) * hauteur : Math.sin(a) * 0.4;
    const z = Math.cos(a) * (largeur / 2);
    p.setXYZ(i, v.y, y * (1 + rel * 0.12) + rel * 0.15, z * (1 + rel * 0.18)); // X : le long de la galerie
  }
  voute.computeVertexNormals();
  const coque = new THREE.Mesh(voute, roc);
  coque.position.set(x0 + longueur / 2, 0, 0);
  coque.receiveShadow = true;
  g.add(coque);

  if (front != null) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(largeur * 1.1, hauteur * 1.1, 24, 24), materiauSurface('roc', [2, 1.6]));
    const fp = face.geometry.attributes.position;
    const ff = champ(32, 32, 3, 5);
    for (let i = 0; i < fp.count; i++) {
      const ind = (u) => Math.min(31, Math.max(0, Math.round(u * 31)));
      const xi = ind(fp.getX(i) / (largeur * 1.1) + 0.5), yi = ind(fp.getY(i) / (hauteur * 1.1) + 0.5);
      // relief vers l'intérieur du roc seulement (jamais vers la machine), aplani autour du collet
      const yw = fp.getY(i) + hauteur * 0.55 - 0.05, zw = -fp.getX(i);
      const pres = collet ? Math.min(1, Math.hypot(yw - collet[0], zw - collet[1]) / 0.6) : 1;
      fp.setZ(i, -ff[yi * 32 + xi] * 0.3 * pres * pres);
    }
    face.geometry.computeVertexNormals();
    face.rotation.y = -Math.PI / 2;
    face.position.set(front, hauteur * 0.55 - 0.05, 0);
    face.receiveShadow = true;
    face.name = 'front de taille';
    g.add(face);
  }
  return { groupe: g, sol };
}

// ---------------------------------------------------------------- scène, caméra, boucle

export function creerScene(conteneur, qualite) {
  const renderer = new THREE.WebGLRenderer({ antialias: qualite.aa, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualite.dpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = qualite.ombres;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  conteneur.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0f12);
  scene.fog = new THREE.FogExp2(0x15171a, 0.055);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 80);
  camera.position.set(5, 3, 6);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.minDistance = 0.6;
  controls.maxDistance = 14;
  controls.rotateSpeed = qualite.tactile ? 0.6 : 0.8;
  controls.zoomSpeed = 0.9;
  controls.screenSpacePanning = true;

  // Éclairage de galerie : ambiance froide très basse, projecteur de travail (ombres), lumière d'appoint chaude.
  const hemi = new THREE.HemisphereLight(0x9fb0c4, 0x2a2622, 0.55);
  scene.add(hemi);
  const projecteur = new THREE.SpotLight(0xfff1dc, 60, 22, Math.PI / 4.2, 0.55, 1.6);
  projecteur.position.set(3.5, 3.6, 3.2);
  projecteur.castShadow = qualite.ombres;
  projecteur.shadow.mapSize.set(qualite.carte, qualite.carte);
  projecteur.shadow.bias = -0.0004;
  projecteur.shadow.normalBias = 0.02;
  projecteur.shadow.camera.near = 0.5;
  projecteur.shadow.camera.far = 18;
  scene.add(projecteur, projecteur.target);
  const appoint = new THREE.PointLight(0xffc98a, 8, 9, 1.8);
  appoint.position.set(-2.5, 2.6, -1.8);
  scene.add(appoint);
  const contre = new THREE.DirectionalLight(0x8fa6c8, 0.5);
  contre.position.set(-4, 3, 5);
  scene.add(contre);

  // ---------------------------------------------------------------- caméra fluide

  const vise = { pos: null, cible: null }; // vue à rejoindre (null : libre)
  let suivre = null; // () => Vector3 : point suivi par la cible de l'orbite
  let tremble = 0; // amplitude du tremblement (m)
  let limites = null; // galerie : { x0, x1, demi, hauteur }
  const decalage = new THREE.Vector3();
  controls.addEventListener('start', () => { vise.pos = null; vise.cible = null; });

  /** Rejoint une vue (position de la caméra, point visé) en douceur. */
  function allerA(pos, cible, instant = false) {
    vise.cible = new THREE.Vector3(...cible);
    vise.pos = new THREE.Vector3(...pos);
    // écran en hauteur (téléphone) : la caméra recule pour garder la même largeur de scène
    if (camera.aspect < 0.8) vise.pos.sub(vise.cible).multiplyScalar(Math.min(1.8, 0.95 / camera.aspect)).add(vise.cible);
    if (instant) { camera.position.copy(vise.pos); controls.target.copy(vise.cible); vise.pos = vise.cible = null; }
  }

  function redimensionner() {
    const w = conteneur.clientWidth || 1, h = conteneur.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // téléphone en hauteur : champ plus large pour garder la machine entière
    camera.fov = w / h < 0.8 ? 58 : 45;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(redimensionner);
  ro.observe(conteneur);
  redimensionner();

  // ---------------------------------------------------------------- boucle

  const majs = new Set();
  let enCours = true, dernier = performance.now(), lentes = 0, dprBaisse = false;
  const horloge = { t: 0 };
  function image(now) {
    if (!enCours) return;
    requestAnimationFrame(image);
    if (document.hidden) { dernier = now; return; }
    const dt = Math.min(0.1, (now - dernier) / 1000);
    dernier = now;
    horloge.t += dt;
    for (const f of majs) f(dt, horloge.t);
    // Caméra : vue visée (rapprochement amorti, indépendant du nombre d'images par seconde), puis suivi.
    const k = 1 - Math.exp(-dt * 3.2);
    if (vise.pos) {
      camera.position.lerp(vise.pos, k);
      controls.target.lerp(vise.cible, k);
      if (camera.position.distanceTo(vise.pos) < 0.005 && controls.target.distanceTo(vise.cible) < 0.005) vise.pos = vise.cible = null;
    } else if (suivre) {
      const p = suivre();
      const d = p.clone().sub(controls.target).multiplyScalar(1 - Math.exp(-dt * 4));
      controls.target.add(d);
      camera.position.add(d);
    }
    controls.update();
    // La caméra reste dans la galerie (jamais derrière le roc).
    if (limites) {
      const c = camera.position, L = limites;
      c.x = Math.min(L.x1 - 0.15, Math.max(L.x0 + 0.3, c.x));
      c.y = Math.min(L.hauteur - 0.35, Math.max(0.25, c.y));
      const a = Math.asin(Math.min(1, Math.pow(Math.max(0, c.y) / L.hauteur, 1 / PROFIL)));
      const zMax = Math.max(0.2, L.demi * 0.9 * Math.cos(a) - 0.3);
      c.z = Math.min(zMax, Math.max(-zMax, c.z));
    }
    // Tremblement (marteau, moteur) : petit décalage aléatoire de la caméra, retiré après le rendu.
    if (tremble > 0) {
      decalage.set((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(tremble);
      camera.position.add(decalage);
    }
    renderer.render(scene, camera);
    if (tremble > 0) camera.position.sub(decalage);
    // Images lentes pendant 3 s : rapport de pixels ramené à 1 (une seule fois).
    if (!dprBaisse && horloge.t > 3) {
      lentes = dt > 0.045 ? lentes + dt : Math.max(0, lentes - dt);
      if (lentes > 3) { dprBaisse = true; renderer.setPixelRatio(1); redimensionner(); }
    }
  }
  requestAnimationFrame(image);

  return {
    renderer, scene, camera, controls, projecteur, appoint, hemi,
    allerA,
    suivre(f) { suivre = f; },
    trembler(a) { tremble = a; },
    limiter(L) { limites = L; },
    surImage(f) { majs.add(f); return () => majs.delete(f); },
    detruire() {
      enCours = false;
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose?.(); }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
