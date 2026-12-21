// Scène commune des simulations : rendu, caméra fluide, éclairage de galerie de mine, décor (sol boueux, parois de
// roc, front de taille) et boucle d'animation.
//
// Rendu : tons ACES, environnement de studio très atténué (reflets de l'acier sans « ciel »), une lumière principale
// qui porte les ombres (ordinateur et tablette), un projecteur de travail, une lumière d'ambiance froide et du
// brouillard (poussière de la galerie). Si les images deviennent lentes, l'affichage s'allège tout seul par paliers
// (rapport de pixels, occlusion ambiante, ombres).
// Caméra : orbite amortie (doigt ou souris), vues prédéfinies rejointes en douceur, mode « suivre » qui garde la tête
// de rotation au centre, léger tremblement quand le marteau frappe.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { detecterAppareil, noteAppareil, surveillerBatterie, noteEconomie } from './appareil.js';

/** Préférence de qualité graphique gardée sur l'appareil (menu Réglages de l'écran de simulation). */
export const CLE_QUALITE = 'pieces3d.simulation.qualite';
export const NIVEAUX = ['basse', 'moyenne', 'haute'];
/** Qualité choisie : 'auto' ou un niveau ; `adresse` vrai si l'adresse (?qualite=) l'impose. */
export function qualiteChoisie() {
  const q = new URLSearchParams(location.search).get('qualite');
  if (NIVEAUX.includes(q)) return { choix: q, adresse: true };
  let p = null;
  try { p = localStorage.getItem(CLE_QUALITE); } catch { /* stockage bloqué */ }
  return { choix: NIVEAUX.includes(p) ? p : 'auto', adresse: false };
}

/** Appareil et qualité graphique. Le genre d'appareil (téléphone, tablette, ordinateur) et sa force (carte graphique,
 *  mémoire, cœurs, économie de données : appareil.js) donnent le niveau automatique ; l'adresse (?qualite=)
 *  l'emporte sur la préférence gardée (Réglages), qui l'emporte sur le choix automatique.
 *  → réglages du niveau + { niveau, tactile, auto, appareil ('telephone'|'tablette'|'ordinateur'), raison, carte,
 *  note (phrase de Réglages) }. */
export function appareil() {
  const d = detecterAppareil();
  const { choix } = qualiteChoisie();
  const auto = choix === 'auto';
  const niveau = auto ? d.niveau : choix;
  const R = {
    haute: { dpr: 1.75, ombres: true, carte: 2048, facettes: 1, particules: 1400, aa: true, post: true, texture: 1024 },
    moyenne: { dpr: 1.5, ombres: true, carte: 1024, facettes: 0.5, particules: 500, aa: true, post: false, texture: 512 },
    basse: { dpr: 1.25, ombres: false, carte: 512, facettes: 0.5, particules: 300, aa: false, post: false, texture: 256 },
  }[niveau];
  // (« carte » : taille de la carte d'ombre ; le nom de la carte graphique est dans carteGraphique)
  const q = { niveau, tactile: d.tactile, auto, appareil: d.genre, raison: auto ? d.raison : '', carteGraphique: d.carte, ...R };
  q.note = noteAppareil(q);
  return q;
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

/** Champ de bruit lissé périodique (taille w × w) : octaves à partir d'une grille de `depart` cases. */
function fbm(w, octaves, graine, depart = 4) {
  let s = graine * 9301 + 49297;
  const alea = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const out = new Float32Array(w * w);
  let amp = 1, tot = 0;
  for (let o = 0; o < octaves; o++) {
    const n = depart << o;
    if (n > w) break;
    const g = new Float32Array(n * n).map(alea);
    for (let y = 0; y < w; y++) {
      const fy = (y / w) * n, iy = Math.floor(fy), ty0 = fy - iy, ty = ty0 * ty0 * (3 - 2 * ty0);
      const r0 = (iy % n) * n, r1 = ((iy + 1) % n) * n;
      for (let x = 0; x < w; x++) {
        const fx = (x / w) * n, ix = Math.floor(fx), tx0 = fx - ix, tx = tx0 * tx0 * (3 - 2 * tx0);
        const ix1 = (ix + 1) % n;
        const a = g[r0 + ix] + (g[r0 + ix1] - g[r0 + ix]) * tx, c = g[r1 + ix] + (g[r1 + ix1] - g[r1 + ix]) * tx;
        out[y * w + x] += (a + (c - a) * ty) * amp;
      }
    }
    tot += amp; amp *= 0.52;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

/**
 * Couleur, relief (carte de normales), rugosité et occlusion d'une surface : roc de galerie (gris foncé, fissures,
 * grain, suintements humides, quelques taches de rouille) ou sol de boue (gravier, ornières douces, flaques).
 * Rien n'est chargé : tout est dessiné au démarrage.
 */
function texturesSurface(type, taille = 512) {
  const w = taille, N = w * w;
  const roc = type === 'roc';
  const grand = fbm(w, 7, roc ? 3 : 7, 2);    // formes
  const moyen = fbm(w, 5, roc ? 17 : 23, 8);  // bosses
  const fin = fbm(w, 3, roc ? 29 : 31, Math.max(8, w / 8)); // grain
  const fiss = fbm(w, 5, roc ? 41 : 43, 4);   // fissures (crêtes du bruit)
  const tache = fbm(w, 4, roc ? 53 : 59, 2);  // humidité, rouille, flaques
  const H = new Float32Array(N), couleur = new Uint8ClampedArray(N * 4), rug = new Uint8ClampedArray(N * 4), haut = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const crete = 1 - Math.abs(fiss[i] * 2 - 1);
    const fissure = Math.pow(Math.max(0, crete - 0.86) / 0.14, 2); // 0 à 1 sur les lignes de fissure
    let h, r, g, b, ro;
    if (roc) {
      h = grand[i] * 0.58 + moyen[i] * 0.36 + fin[i] * 0.04 - fissure * 0.35;
      const l = 30 + h * 70 - fissure * 22 + (fin[i] - 0.5) * 30;
      const brun = (tache[i] - 0.5) * 18, rouille = Math.max(0, tache[i] - 0.68) * 160 * Math.max(0, moyen[i] - 0.45);
      const humide = Math.max(0, 0.38 - tache[i]) * 2.2; // suintements : plus sombre et brillant
      r = (l + brun + rouille) * (1 - humide * 0.35); g = (l + brun * 0.6 + rouille * 0.45) * (1 - humide * 0.33); b = (l * 1.02 - brun * 0.3) * (1 - humide * 0.3);
      ro = 0.9 - humide * 0.45 - fin[i] * 0.05;
    } else {
      const flaque = Math.max(0, 0.4 - tache[i]) / 0.4; // 0 à 1 au fond des flaques
      // gravier : en plaques (là où le bruit moyen est haut), pas partout
      const gravier = Math.max(0, fin[i] - 0.62) * 5 * Math.max(0, moyen[i] - 0.45) * 3 * (1 - flaque);
      h = grand[i] * 0.5 + moyen[i] * 0.35 + fin[i] * 0.15 * (0.3 + moyen[i]) - flaque * 0.6 + gravier * 0.2;
      const l = 36 + moyen[i] * 26 + grand[i] * 20 + gravier * 44 - flaque * 22;
      r = l + (tache[i] - 0.5) * 10; g = l * 0.97; b = l * 0.9;
      ro = flaque > 0.05 ? 0.05 + (1 - flaque) * 0.4 : 0.72 + fin[i] * 0.2 - Math.max(0, 0.5 - tache[i]) * 0.5;
      if (flaque > 0.05) h = (grand[i] * 0.4 + moyen[i] * 0.35) * (1 - flaque) + 0.15 * flaque; // eau : surface plane
    }
    H[i] = h;
    couleur[i * 4] = r; couleur[i * 4 + 1] = g; couleur[i * 4 + 2] = b; couleur[i * 4 + 3] = 255;
    rug[i * 4] = 255; rug[i * 4 + 1] = Math.max(0, Math.min(1, ro)) * 255; rug[i * 4 + 2] = 0; rug[i * 4 + 3] = 255; // vert : rugosité
    haut[i] = h;
  }
  // Normales (relief) et occlusion : creux plus sombres.
  const nor = new Uint8ClampedArray(N * 4);
  const k = roc ? 6.5 : 3.6;
  const Hx = (x, y) => H[((y + w) % w) * w + ((x + w) % w)];
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const dx = (Hx(x + 1, y) - Hx(x - 1, y)) * k * (w / 512), dy = (Hx(x, y + 1) - Hx(x, y - 1)) * k * (w / 512);
    const l = Math.hypot(dx, dy, 1), o = (y * w + x) * 4;
    nor[o] = (-dx / l * 0.5 + 0.5) * 255; nor[o + 1] = (-dy / l * 0.5 + 0.5) * 255; nor[o + 2] = (1 / l * 0.5 + 0.5) * 255; nor[o + 3] = 255;
    // occlusion : différence avec la moyenne locale
    const moy = (Hx(x - 3, y) + Hx(x + 3, y) + Hx(x, y - 3) + Hx(x, y + 3)) / 4;
    rug[o] = Math.max(0, Math.min(1, 1 - Math.max(0, moy - H[y * w + x]) * 6)) * 255; // rouge : occlusion
  }
  const toile = (data) => {
    const c = document.createElement('canvas');
    c.width = c.height = w;
    c.getContext('2d').putImageData(new ImageData(data, w, w), 0, 0);
    return c;
  };
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const orm = tex(toile(rug));
  return { map: tex(toile(couleur), true), normalMap: tex(toile(nor)), roughnessMap: orm, aoMap: orm };
}

const cacheSurfaces = new Map();
/** Matériau de roc ou de boue ; repeat : répétitions de la texture ; taille : définition des textures (px). */
export function materiauSurface(type, repeat = [4, 4], taille = 512) {
  const cle = `${type}-${taille}`;
  if (!cacheSurfaces.has(cle)) cacheSurfaces.set(cle, texturesSurface(type, taille));
  const t = Object.fromEntries(Object.entries(cacheSurfaces.get(cle)).map(([k, x]) => [k, x]));
  const clones = {};
  for (const [k, x] of Object.entries(t)) { if (!clones[x.uuid]) { clones[x.uuid] = x.clone(); clones[x.uuid].repeat.set(...repeat); clones[x.uuid].needsUpdate = true; } t[k] = clones[x.uuid]; }
  return new THREE.MeshStandardMaterial({ ...t, roughness: 1, metalness: 0, aoMapIntensity: 0.8, normalScale: new THREE.Vector2(1.3, 1.3), envMapIntensity: type === 'roc' ? 0.6 : 1 });
}

/**
 * Galerie de mine autour de la machine : sol de boue, deux parois et un toit voûté en roc (sommets déplacés pour un
 * profil irrégulier), éventuellement un front de taille (paroi au bout, plan YZ à x = front).
 * largeur, hauteur, longueur : dimensions (m), x0 : début de la galerie.
 */
export function creerGalerie({ largeur = 6, hauteur = 4.2, longueur = 16, x0 = -8, front = null, collet = null, qualite }) {
  const g = new THREE.Group();
  g.name = 'galerie';
  const T = qualite.texture || 512;
  const boue = materiauSurface('boue', [longueur / 3.5, largeur / 3.5], T);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(longueur, largeur, 1, 1), boue);
  sol.rotation.x = -Math.PI / 2;
  sol.position.set(x0 + longueur / 2, 0, 0);
  sol.receiveShadow = true;
  g.add(sol);
  // Bourrelet de roc abattu et de boue au pied des parois (le sol ne rejoint jamais la paroi à angle vif).
  if (qualite.niveau !== 'basse') {
    const bf = fbm(64, 4, 71, 4);
    for (const cote of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(longueur, 1.0, Math.round(longueur * 6), 8).rotateX(-Math.PI / 2);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), t = p.getZ(i) / 1.0 + 0.5; // t : 0 côté galerie, 1 contre la paroi
        const n = bf[Math.min(63, Math.round((t * 0.25) * 63)) * 64 + Math.min(63, Math.round((x / longueur + 0.5) * 63))];
        const h = Math.pow(t, 1.6) * (0.28 + n * 0.5) + (t > 0.05 ? (n - 0.5) * 0.04 : 0);
        p.setY(i, Math.max(0, h));
      }
      geo.computeVertexNormals();
      const bourrelet = new THREE.Mesh(geo, boue);
      if (cote < 0) bourrelet.scale.z = -1;
      bourrelet.position.set(x0 + longueur / 2, 0.003, cote * (largeur / 2 - 0.55));
      bourrelet.receiveShadow = true;
      g.add(bourrelet);
    }
  }

  // Voûte : parois presque verticales, toit voûté, extrudée le long de X ; relief à deux échelles (gros blocs
  // dynamités, aspérités). Même déplacement pour la voûte et pour le grillage posé dessus.
  const roc = materiauSurface('roc', [1 / 3.2, 1 / 3.2], T); // coordonnées en mètres (deplacer)
  roc.side = THREE.DoubleSide;
  const fin = qualite.niveau === 'haute';
  const segL = qualite.niveau === 'basse' ? 24 : fin ? 120 : 48, segA = qualite.niveau === 'basse' ? 18 : fin ? 96 : 36;
  const R = 128, gros = champ(R, R, 3, 21), petit = fbm(R, 4, 33, 8);
  const lire = (c, u, w) => {
    // lecture bilinéaire, périodique en u
    const x = (((u % 1) + 1) % 1) * R, y = Math.min(R - 1.001, Math.max(0, w * (R - 1)));
    const x0 = Math.floor(x) % R, x1 = (x0 + 1) % R, y0 = Math.floor(y), y1 = Math.min(R - 1, y0 + 1), tx = x - Math.floor(x), ty = y - y0;
    const A = c[y0 * R + x0] + (c[y0 * R + x1] - c[y0 * R + x0]) * tx, B = c[y1 * R + x0] + (c[y1 * R + x1] - c[y1 * R + x0]) * tx;
    return A + (B - A) * ty;
  };
  const surface = (a, l, retrait = 0) => {
    // a : angle autour de l'axe ; l : position le long de la galerie (-L/2 à L/2) ; retrait : vers l'axe (m)
    const u = a / (Math.PI * 2), w = l / longueur + 0.5;
    const rel = (lire(gros, u, w) - 0.5) * 0.5 + (fin ? (lire(petit, u * 3, w * 3 % 1) - 0.5) * 0.18 : 0);
    const sa = Math.sin(a);
    const y = sa >= 0 ? Math.pow(sa, PROFIL) * hauteur : sa * 0.4;
    const z = Math.cos(a) * (largeur / 2);
    const k = 1 - retrait / Math.max(0.5, Math.hypot(y, z));
    return [l, (y * (1 + rel * 0.12) + rel * 0.15) * k, z * (1 + rel * 0.18) * k];
  };
  const deplacer = (geo, retrait = 0) => {
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      p.setXYZ(i, ...surface(Math.atan2(v.z, v.x), v.y, retrait));
    }
    // Coordonnées de texture en mètres : u le long du profil (longueur d'arc réelle, sinon la texture s'étire sur les
    // parois presque verticales), v le long de la galerie.
    const uv = geo.attributes.uv, nc = geo.parameters.radialSegments + 1;
    for (let r = 0; r < p.count / nc; r++) {
      let d = 0;
      for (let c = 0; c < nc; c++) {
        const i = r * nc + c;
        if (c > 0) d += Math.hypot(p.getY(i) - p.getY(i - 1), p.getZ(i) - p.getZ(i - 1));
        uv.setXY(i, d, p.getX(i));
      }
    }
    geo.computeVertexNormals();
    return geo;
  };
  const voute = deplacer(new THREE.CylinderGeometry(1, 1, longueur, segA, segL, true, 0, Math.PI * 2));
  const coque = new THREE.Mesh(voute, roc);
  coque.position.set(x0 + longueur / 2, 0, 0);
  coque.receiveShadow = true;
  g.add(coque);

  // Grillage soudé (mailles de 10 cm, fil galvanisé un peu rouillé) boulonné au roc, à partir de 1,2 m du sol :
  // ce qu'on voit dans toutes les galeries des vidéos de chantier. Plaques de boulons d'ancrage tous les 1,2 m.
  if (qualite.niveau !== 'basse') {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 256, 256);
    for (let k = 0; k < 4; k++) {
      x.fillStyle = 'rgba(150,152,150,1)';
      x.fillRect(k * 64, 0, 3, 256);
      x.fillRect(0, k * 64, 256, 3);
    }
    // rouille et boue sur le fil
    const img = x.getImageData(0, 0, 256, 256);
    for (let i = 0; i < img.data.length; i += 4) if (img.data[i + 3] > 0) { const r = Math.random(); img.data[i] -= r * 40; img.data[i + 1] -= r * 55; img.data[i + 2] -= r * 70; }
    x.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    const debut = Math.asin(Math.pow(1.2 / hauteur, 1 / PROFIL)); // angle où la paroi atteint 1,2 m
    const geo = new THREE.CylinderGeometry(1, 1, longueur, segA, segL, true, debut - Math.PI / 2, Math.PI - 2 * debut);
    // (CylinderGeometry : angle mesuré depuis +Z ; on passe par atan2(z, x) dans surface())
    deplacer(geo, 0.035);
    t.repeat.set(1 / 0.4, 1 / 0.4); // coordonnées en mètres : 4 mailles de 10 cm par tuile
    const grillage = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.55, roughness: 0.55, alphaToCoverage: true }));
    grillage.position.copy(coque.position);
    grillage.castShadow = false; // fil de 4 mm : trop fin pour la carte d'ombre (lignes parasites)
    grillage.name = 'grillage';
    g.add(grillage);
    // plaques de boulons d'ancrage (dômes d'acier) sur le grillage
    const pas = 1.2, plaques = [];
    for (let l = -longueur / 2 + 0.6; l < longueur / 2; l += pas) {
      for (let a = debut + 0.12; a < Math.PI - debut; a += 0.3) {
        plaques.push([a, l + ((Math.round(a / 0.3) % 2) * pas) / 2]);
      }
    }
    const pl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.09, 0.025, 4).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ color: 0x6d6a64, metalness: 0.6, roughness: 0.6 }), plaques.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), Pn = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    plaques.forEach(([a, l], i) => {
      P.set(...surface(a, l, 0.05));
      Pn.set(...surface(a, l, 0.3)).sub(P).normalize(); // vers l'axe
      q.setFromUnitVectors(up, Pn);
      m.compose(P, q, new THREE.Vector3(1, 1, 1));
      pl.setMatrixAt(i, m);
    });
    pl.position.copy(coque.position);
    pl.castShadow = false;
    g.add(pl);
  }

  if (front != null) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(largeur * 1.1, hauteur * 1.1, 24, 24), materiauSurface('roc', [1.6, 1.3], T));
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

// ---------------------------------------------------------------- garde des effets d'image

/** Valeur la plus haute gardée avant le halo (les reflets ordinaires de la scène restent sous 50). */
const PLAFOND = 64;

/**
 * Passe de garde, placée avant le halo. L'image de la scène est en demi-flottants : un point peut y valoir « non
 * numérique » (normale nulle d'un triangle aplati, voir sansAplatis dans fusion.js) ou l'infini (reflet au-delà de
 * 65 504). Le flou du halo étale une telle valeur sur des centaines de points, et les tons ACES la rendent noire :
 * un grand carré noir, ou toute l'image, le temps d'une image. Ici, un point invalide reprend la moyenne de ses
 * voisins valides, et les valeurs sont plafonnées.
 */
const GARDE = {
  name: 'GardeNombres',
  uniforms: { tDiffuse: { value: null }, plafond: { value: PLAFOND } },
  vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform highp sampler2D tDiffuse; uniform float plafond;
    // Vrai si une composante n'est pas un nombre fini. Le test porte sur les bits (exposant tout à 1) : un
    // compilateur de shaders peut retirer une comparaison comme x != x, pas celle-ci.
    bool invalide(vec4 c) {
      ivec4 e = floatBitsToInt(c) & 0x7f800000;
      return e.r == 0x7f800000 || e.g == 0x7f800000 || e.b == 0x7f800000 || e.a == 0x7f800000;
    }
    void main() {
      ivec2 p = ivec2(gl_FragCoord.xy), fin = textureSize(tDiffuse, 0) - 1;
      vec4 c = texelFetch(tDiffuse, p, 0);
      if (invalide(c)) {
        vec4 s = vec4(0.0); float n = 0.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec4 v = texelFetch(tDiffuse, clamp(p + ivec2(i, j), ivec2(0), fin), 0);
          if (!invalide(v)) { s += v; n += 1.0; }
        }
        c = n > 0.0 ? s / n : vec4(0.0, 0.0, 0.0, 1.0);
      }
      gl_FragColor = vec4(clamp(c.rgb, 0.0, plafond), c.a);
    }`,
};

// ---------------------------------------------------------------- scène, caméra, boucle

export function creerScene(conteneur, qualite) {
  const renderer = new THREE.WebGLRenderer({ antialias: qualite.aa && !qualite.post, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualite.dpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = qualite.post ? 0.92 : 1.05;
  renderer.shadowMap.enabled = qualite.ombres;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  conteneur.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0f12);
  scene.fog = new THREE.FogExp2(0x15171a, 0.055);
  let reflets = null; // cible de rendu qui porte l'environnement (reflets), à libérer à la fermeture
  function faireReflets() {
    const pmrem = new THREE.PMREMGenerator(renderer), salle = new RoomEnvironment();
    reflets?.dispose();
    reflets = pmrem.fromScene(salle, 0.04);
    scene.environment = reflets.texture;
    pmrem.dispose(); salle.dispose();
  }
  faireReflets();
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 80);
  camera.position.set(5, 3, 6);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.minDistance = 0.25;
  controls.maxDistance = 14;
  // la molette (ou le pincement) rapproche vers l'endroit pointé, pas seulement vers le centre de l'orbite
  controls.zoomToCursor = true;
  controls.rotateSpeed = qualite.tactile ? 0.6 : 0.8;
  controls.zoomSpeed = 0.9;
  controls.screenSpacePanning = true;

  // Post-traitement (ordinateur) : anticrénelage multiéchantillon, occlusion ambiante (GTAO : contact des pièces
  // entre elles et avec le sol), garde contre les valeurs invalides, halo léger des surfaces très éclairées, puis
  // tons ACES, vignettage et grain de capteur.
  let composer = null, gtao = null;
  if (qualite.post) {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    gtao = new GTAOPass(scene, camera, 1, 1);
    gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 16 });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    gtao.blendIntensity = 1;
    composer.addPass(gtao);
    composer.addPass(new ShaderPass(GARDE)); // avant le halo : aucune valeur invalide ne doit atteindre son flou
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.22, 0.55, 0.9));
    composer.addPass(new OutputPass());
    const finition = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, temps: { value: 0 }, grain: { value: 0.035 }, vignette: { value: 0.32 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float temps, grain, vignette; varying vec2 vUv;
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec4 c = texture2D(tDiffuse, vUv);
          vec2 d = vUv - 0.5;
          c.rgb *= 1.0 - vignette * smoothstep(0.25, 0.85, length(d * vec2(1.15, 1.0)));
          c.rgb += (h(vUv * 1000.0 + temps) - 0.5) * grain;
          gl_FragColor = c;
        }`,
    });
    composer.addPass(finition);
    composer.finition = finition;
  }

  // Éclairage de galerie : ambiance froide très basse, projecteur de travail (ombres), lumière d'appoint chaude.
  // Contraste de galerie : peu de lumière ambiante, un projecteur fort et rasant (il fait ressortir le relief du roc).
  const hemi = new THREE.HemisphereLight(0x9fb0c4, 0x2a2622, qualite.post ? 0.3 : 0.55);
  scene.add(hemi);
  const projecteur = new THREE.SpotLight(0xffecd2, qualite.post ? 80 : 60, 24, Math.PI / 4, 0.75, 1.6);
  projecteur.position.set(3.0, 3.5, 2.8);
  projecteur.castShadow = qualite.ombres;
  projecteur.shadow.mapSize.set(qualite.carte, qualite.carte);
  projecteur.shadow.bias = -0.0004;
  projecteur.shadow.normalBias = 0.02;
  projecteur.shadow.camera.near = 0.5;
  projecteur.shadow.camera.far = 18;
  scene.add(projecteur, projecteur.target);
  const appoint = new THREE.PointLight(0xffc98a, qualite.post ? 11 : 8, 9, 1.8);
  appoint.position.set(-2.5, 2.6, -1.8);
  scene.add(appoint);
  const contre = new THREE.DirectionalLight(0x8fa6c8, qualite.post ? 0.75 : 0.5);
  contre.position.set(-4, 3, 5);
  scene.add(contre);

  // ---------------------------------------------------------------- caméra fluide

  const vise = { pos: null, cible: null }; // vue à rejoindre (null : libre)
  let suivre = null; // () => Vector3 : point suivi par la cible de l'orbite
  let tremble = 0; // amplitude du tremblement (m)
  let limites = null; // galerie : { x0, x1, demi, hauteur }
  const decalage = new THREE.Vector3();
  controls.addEventListener('start', () => { vise.pos = null; vise.cible = null; });

  // Mouvements réduits (réglage de l'appareil) : pas de tremblement, vues rejointes d'un coup.
  const calme = matchMedia('(prefers-reduced-motion: reduce)');

  /** Ramène un point dans la galerie (jamais derrière le roc). */
  function borner(c) {
    const L = limites;
    if (!L) return c;
    c.x = Math.min(L.x1 - 0.15, Math.max(L.x0 + 0.3, c.x));
    if (L.forme === 'boite') {
      // galerie à parois droites et toit plat (place de travail de la visite) : limites déjà prises à l'intérieur
      // du soutènement (treillis)
      c.y = Math.min(L.hauteur, Math.max(0.5, c.y));
      c.z = Math.min(L.demi, Math.max(-L.demi, c.z));
    } else {
      c.y = Math.min(L.hauteur - 0.35, Math.max(0.25, c.y));
      const a = Math.asin(Math.min(1, Math.pow(Math.max(0, c.y) / L.hauteur, 1 / PROFIL)));
      const zMax = Math.max(0.2, L.demi * 0.9 * Math.cos(a) - 0.3);
      c.z = Math.min(zMax, Math.max(-zMax, c.z));
    }
    return c;
  }

  // ---------------------------------------------------------------- se déplacer librement
  // Clavier (ordinateur) : W A S D (Z Q S D sur un clavier français : même place) pour avancer, reculer et aller de
  // côté à hauteur constante, R pour monter, V pour descendre, Maj pour aller plus vite. La caméra et le point visé
  // bougent ensemble : on se promène dans la galerie au lieu de tourner autour d'un seul point.
  const touches = new Set();
  const DEPLACE = { KeyW: 1, KeyS: 1, KeyA: 1, KeyD: 1, KeyR: 1, KeyV: 1 };
  let surDeplacement = null; // prévient l'écran (ex. : arrêter « Suivre la tête »)
  const champ = (t) => t?.closest?.('input, select, textarea, [contenteditable=""], [contenteditable="true"]');
  const toucheBas = (ev) => {
    if (!DEPLACE[ev.code] || ev.ctrlKey || ev.metaKey || ev.altKey || champ(ev.target)) return;
    touches.add(ev.code);
    ev.preventDefault();
    ev.stopImmediatePropagation(); // pas de raccourci de l'écran sur ces touches
  };
  const toucheHaut = (ev) => { touches.delete(ev.code); };
  const toutLacher = () => touches.clear();
  window.addEventListener('keydown', toucheBas, true);
  window.addEventListener('keyup', toucheHaut, true);
  window.addEventListener('blur', toutLacher);
  const avant = new THREE.Vector3(), cote = new THREE.Vector3(), pas = new THREE.Vector3(), avantPos = new THREE.Vector3();
  const HAUT = new THREE.Vector3(0, 1, 0);

  /** Déplace la caméra et le point visé ensemble ; la caméra reste dans la galerie. */
  function deplacer(v) {
    avantPos.copy(camera.position);
    camera.position.add(v);
    borner(camera.position);
    controls.target.add(pas.subVectors(camera.position, avantPos));
  }

  function majClavier(dt, rapide) {
    if (!touches.size) return;
    if (document.activeElement && champ(document.activeElement)) { touches.clear(); return; }
    camera.getWorldDirection(avant);
    avant.y = 0;
    if (avant.lengthSq() < 1e-6) avant.set(0, 0, -1);
    avant.normalize();
    cote.crossVectors(avant, HAUT).normalize();
    const v = new THREE.Vector3();
    if (touches.has('KeyW')) v.add(avant);
    if (touches.has('KeyS')) v.sub(avant);
    if (touches.has('KeyD')) v.add(cote);
    if (touches.has('KeyA')) v.sub(cote);
    if (touches.has('KeyR')) v.y += 1;
    if (touches.has('KeyV')) v.y -= 1;
    if (v.lengthSq() === 0) return;
    vise.pos = vise.cible = null; // une vue en cours de route est abandonnée
    surDeplacement?.();
    deplacer(v.normalize().multiplyScalar((rapide ? 4 : 1.4) * dt)); // m/s : pas de marche, Maj = pressé
  }
  let majRapide = false;
  const suivreMaj = (ev) => { majRapide = ev.shiftKey; };
  window.addEventListener('keydown', suivreMaj);
  window.addEventListener('keyup', suivreMaj);

  // Molette : arrivé tout près du point visé, la caméra ne bloquait plus (distance minimale) ; elle passe maintenant
  // au travers et continue d'avancer vers l'endroit pointé par la souris.
  const rayon = new THREE.Raycaster();
  const souris = new THREE.Vector2();
  const molette = (ev) => {
    if (ev.deltaY >= 0 || ev.ctrlKey) return;
    if (camera.position.distanceTo(controls.target) > controls.minDistance * 1.6) return;
    const r = renderer.domElement.getBoundingClientRect();
    souris.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    rayon.setFromCamera(souris, camera);
    vise.pos = vise.cible = null;
    deplacer(rayon.ray.direction.clone().multiplyScalar(Math.min(0.2, Math.abs(ev.deltaY) * 0.001 + 0.04)));
  };
  renderer.domElement.addEventListener('wheel', molette, { passive: true });

  /** Rejoint une vue (position de la caméra, point visé) en douceur.
   *  recul : recul maximal de la caméra sur un écran en hauteur (1 : vue prise telle quelle). */
  function allerA(pos, cible, instant = false, recul = 1.8) {
    instant = instant || calme.matches;
    vise.cible = new THREE.Vector3(...cible);
    vise.pos = new THREE.Vector3(...pos);
    // écran en hauteur (téléphone) : la caméra recule pour garder la même largeur de scène
    if (camera.aspect < 0.8 && recul > 1) vise.pos.sub(vise.cible).multiplyScalar(Math.min(recul, 0.95 / camera.aspect)).add(vise.cible);
    // la vue visée reste dans la galerie : sinon elle ne serait jamais atteinte et retiendrait la caméra
    borner(vise.pos);
    if (instant) { camera.position.copy(vise.pos); controls.target.copy(vise.cible); vise.pos = vise.cible = null; }
  }

  function redimensionner() {
    const w = conteneur.clientWidth || 1, h = conteneur.clientHeight || 1;
    renderer.setSize(w, h, false);
    if (composer) {
      const r = renderer.getPixelRatio();
      composer.setPixelRatio(r);
      composer.setSize(w, h);
    }
    camera.aspect = w / h;
    // téléphone en hauteur : champ plus large pour garder la machine entière
    camera.fov = w / h < 0.8 ? 58 : 45;
    camera.updateProjectionMatrix();
  }
  // Changer la taille efface la toile : la scène est redessinée tout de suite, sinon une image noire paraît (rotation de
  // l'écran, barre d'adresse du téléphone qui se replie).
  const ro = new ResizeObserver(() => {
    const t = renderer.getSize(tailleVue);
    if (t.x === (conteneur.clientWidth || 1) && t.y === (conteneur.clientHeight || 1)) return;
    redimensionner();
    reveiller();
    if (enCours && !prepare && !perdu) rendre(0);
  });
  const tailleVue = new THREE.Vector2();

  // ---------------------------------------------------------------- boucle

  function rendre(dt) {
    if (renderer.getContext().isContextLost()) return; // contexte perdu, avis pas encore reçu : three lèverait une erreur
    // Ombres refaites une image sur deux (elles doublent presque les appels de dessin) : un trentième de seconde de
    // retard au plus, invisible sur des pièces de cette taille. Toujours refaites hors de la boucle (dt = 0).
    renderer.shadowMap.needsUpdate = dt === 0 || dt > 0.03 || (ombreTour = !ombreTour);
    if (composer) { composer.finition.uniforms.temps.value = horloge.t % 100; composer.render(dt); } else renderer.render(scene, camera);
  }
  // Rendus de préparation (préparer) : programmes compilés d'avance, dans la bonne variante. Avec le post-traitement
  // (qualité haute), la scène est toujours dessinée dans une cible de rendu (couleurs linéaires, sans rendu des tons :
  // l'OutputPass les fait) : ses programmes ne sont pas ceux de la toile. compileAsync, appelé sans cible, compilait
  // ceux de la toile (jamais servis), et les bons se compilaient pendant la première image où l'objet paraissait.
  let cible1 = null, matPrep = null, ombreTour = false;
  renderer.shadowMap.autoUpdate = false;
  /** f() appelé avec, pour cible de rendu, une cible d'un pixel quand la scène est dessinée par le post-traitement. */
  function surCible(f) {
    if (!composer) return f();
    const avant = renderer.getRenderTarget();
    renderer.setRenderTarget(cible1 ||= new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
    try { return f(); } finally { renderer.setRenderTarget(avant); }
  }
  /** Programmes qu'un objet o pas encore dans la scène demandera et que compile() ne couvre pas : profondeur des ombres
   *  (peau animée des personnages : variante propre) et passe des normales de l'occlusion ambiante (GTAO). Rendu de
   *  préparation sur une cible d'un pixel, o seul dessiné (les autres maillages mis hors calque le temps du rendu ; les
   *  lumières gardées : mêmes programmes), avec la matière des normales du GTAO en remplacement (qualité haute ; en
   *  moyenne, une matière simple : seules les ombres comptent). Rien ne change à l'écran ; la carte d'ombre, redessinée à
   *  chaque image, est refaite à l'image suivante. Qualité basse (ni ombres ni GTAO) : rien à faire. */
  function prechaufferObjet(o) {
    if (o.parent || (!renderer.shadowMap.enabled && !gtao)) return;
    const masques = [], fixes = [];
    scene.traverse((c) => { if (c.isMesh || c.isLine || c.isPoints || c.isSprite) { masques.push([c, c.layers.mask]); c.layers.mask = 0; } });
    o.traverse((c) => { fixes.push([c, c.frustumCulled]); c.frustumCulled = false; });
    const avant = renderer.getRenderTarget(), remplace = scene.overrideMaterial;
    scene.add(o);
    scene.overrideMaterial = gtao ? gtao.normalMaterial : (matPrep ||= new THREE.MeshBasicMaterial());
    renderer.setRenderTarget(cible1 ||= new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
    renderer.shadowMap.needsUpdate = true;
    try {
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(avant);
      scene.overrideMaterial = remplace;
      scene.remove(o);
      for (const [c, m] of masques) c.layers.mask = m;
      for (const [c, f] of fixes) c.frustumCulled = f;
      ombreTour = false; // la carte d'ombre, dessinée avec o seul, est refaite à l'image suivante
      reveiller();
    }
  }
  const majs = new Set();
  let enCours = true, dernier = performance.now(), prepare = false, tDessin = 0, tMesure = 0;
  const horloge = { t: 0, pose: 0 }; // pose : temps donné aux machines, arrêté en pause (rien ne vibre ni ne respire)

  // ---------------------------------------------------------------- repos : rien ne bouge, rien n'est redessiné

  // Simulation en pause et vue immobile : redessiner 60 fois par seconde la même image vide la batterie et chauffe le
  // téléphone. Un relevé de la scène (places, visibilité, matières, lumières, caméra) dit si l'image
  // changerait. Pareil : pas de nouveau dessin, et l'état n'est relu que 10 fois par seconde. Un toucher, une touche
  // ou un clic réveille la boucle tout de suite pour une seconde. Par sûreté, une image est quand même dessinée chaque
  // seconde.
  const REPOS = { calme: 1000, relire: 100, filet: 1000, essai: 500, ecart: 250 }; // ms (valeurs non validées)
  let empPrec = false, repos = false, tReveil = performance.now(), tRelu = 0, tVu = 0, tEssai = 0, tPrec = 0;
  const reveiller = () => { tReveil = performance.now(); repos = false; empPrec = false; };
  const GESTES = ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'touchmove', 'keydown', 'keyup', 'click'];
  for (const g of GESTES) window.addEventListener(g, reveiller, { capture: true, passive: true });
  // En pause, le temps donné aux machines s'arrête : la foreuse ne vibre plus et les aiguilles ne tremblent plus (elles
  // continuaient). Il repart un instant après une commande (étape changée…), pour que les boyaux et les aiguilles se
  // posent, et tant que la séquence de la coupe joue (son manomètre est répété sur la console).
  let enPause = () => false, tAction = 0;
  const REPLACER = 700; // ms (valeur non validée)
  const agir = (ev) => { if (ev.target !== renderer.domElement) tAction = performance.now(); };
  window.addEventListener('click', agir, true);
  window.addEventListener('keydown', agir, true);

  let releve = [], nR = 0, repere = [], nRep = 0; // valeurs relevées à cette image ; celles de l'image de référence
  const mele = (x) => { releve[nR++] = x; };
  const sommes = new WeakMap(); // attribut réécrit → { version, somme } : réécrit à l'identique, il ne compte pas
  function somme(a) {
    let e = sommes.get(a);
    if (!e) sommes.set(a, e = { version: -1, somme: 0 });
    if (e.version !== a.version) {
      const T = a.array;
      let h = 0;
      for (let i = 0; i < T.length; i++) h = (Math.imul(h, 31) + Math.round(T[i] * 1e4)) | 0;
      e.version = a.version; e.somme = h;
    }
    return e.somme;
  }
  function meleMatiere(m) {
    const c = m.color, em = m.emissive;
    if (c) { mele(c.r); mele(c.g); mele(c.b); }
    if (em) { mele(em.r); mele(em.g); mele(em.b); mele(m.emissiveIntensity); }
    mele(m.opacity); mele(m.id); mele(m.version);
    if (m.map) { mele(m.map.id); mele(m.map.version); mele(m.map.offset.x); mele(m.map.offset.y); }
    if (m.emissiveMap) mele(m.emissiveMap.version);
    if (m.uniforms) for (const k in m.uniforms) {
      const v = m.uniforms[k].value;
      if (typeof v === 'number') mele(v); else if (v?.isColor) { mele(v.r); mele(v.g); mele(v.b); } else if (v?.isVector3) { mele(v.x); mele(v.y); mele(v.z); }
    }
  }
  function meleObjet(o) {
    if (!o.visible) return;
    mele(o.id);
    if (o.matrixAutoUpdate) {
      const p = o.position, q = o.quaternion, e = o.scale;
      mele(p.x); mele(p.y); mele(p.z); mele(q.x); mele(q.y); mele(q.z); mele(q.w); mele(e.x); mele(e.y); mele(e.z);
    } else for (let i = 0, M = o.matrix.elements; i < 15; i++) mele(M[i]);
    if (o.isLight) { mele(o.intensity); mele(o.color.r); mele(o.color.g); mele(o.color.b); }
    const g = o.geometry;
    if (g) {
      // (sommets réécrits des boyaux : non lus, ils ne bougent en pause que si leurs raccords bougent)
      mele(g.id);
      if (g.drawRange.count !== Infinity) { mele(g.drawRange.start); mele(g.drawRange.count); }
      if (g.attributes.teinte?.version) mele(somme(g.attributes.teinte)); // particules
      if (o.instanceMatrix) { mele(o.count); mele(somme(o.instanceMatrix)); }
      if (o.morphTargetInfluences) for (const x of o.morphTargetInfluences) mele(x);
      if (Array.isArray(o.material)) o.material.forEach(meleMatiere); else if (o.material) meleMatiere(o.material);
    }
    for (const c of o.children) meleObjet(c);
  }
  /** Relève ce que montrerait l'image : places, matières, lumières, caméra. */
  function relever() {
    nR = 0;
    const p = camera.position, q = camera.quaternion;
    mele(p.x); mele(p.y); mele(p.z); mele(q.x); mele(q.y); mele(q.z); mele(q.w); mele(camera.fov); mele(camera.aspect);
    mele(renderer.domElement.width); mele(renderer.domElement.height); mele(renderer.toneMappingExposure); mele(gtao?.enabled ? 1 : 0);
    meleObjet(scene);
  }
  /** Le relevé est-il celui de la référence ? (à 1 mm près : la vibration du marteau, tirée au hasard, ne compte pas) */
  function pareil() {
    if (nR !== nRep) return false;
    for (let i = 0; i < nR; i++) if (Math.abs(releve[i] - repere[i]) > 0.00125) return false;
    return true;
  }
  const garder = () => { [releve, repere] = [repere, releve]; nRep = nR; };
  /** Faut-il dessiner cette image ? */
  function aDessiner(now) {
    if (tremble > 0 || !enPause()) { empPrec = repos = false; return true; } // en marche : toujours
    if (!repos && (now - tReveil < REPOS.calme || now - tEssai < REPOS.essai)) return true;
    if (!repos && empPrec && now - tPrec < REPOS.ecart) return true;
    relever();
    if (repos) {
      if (!pareil()) { reveiller(); tAction = now; return true; }
      return now - tVu >= REPOS.filet;
    }
    // deux relevés pareils, pris à un quart de seconde d'écart : au repos
    if (!empPrec) { empPrec = true; tPrec = now; garder(); } else if (pareil()) { repos = true; empPrec = false; } else { empPrec = false; tEssai = now; }
    return true;
  }

  // Écran de simulation : la coupe du trou a sa propre animation (séquence), même en pause ; agrandie, elle cache la vue.
  const ecranSim = conteneur.closest('.sm-sim');
  const surPret = (ev) => { enPause = ev.detail?.enPause || enPause; };
  ecranSim?.addEventListener('sim:pret', surPret);
  const fige = (now) => enPause() && now - tAction > REPLACER && !(coupeOuverte() && ecranSim.querySelector('.sm-seq:not([hidden])'));
  const coupeOuverte = () => !!ecranSim?.classList.contains('avec-coupe');
  const vueCachee = () => coupeOuverte() && !!ecranSim.querySelector('.sm-coupe.grande');

  // ---------------------------------------------------------------- contexte graphique perdu

  // Un téléphone peut reprendre la carte graphique (mémoire pleine, autre application) : la vue devenait noire sans
  // rien dire. three refait ses ressources quand le navigateur rend le contexte ; l'environnement des reflets, dessiné
  // une seule fois, est refait ici. Un avis le dit, avec un bouton pour recharger si l'affichage ne revient pas.
  let perdu = false, avis = null, tAvis = 0;
  const surPerte = (ev) => {
    ev.preventDefault();
    perdu = true;
    avis = document.createElement('div');
    avis.setAttribute('role', 'alert');
    avis.style.cssText = 'position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:12px;padding:24px;text-align:center;background:#0d0f12;color:#e9eef4;font:600 16px/1.4 "IBM Plex Sans",system-ui,sans-serif';
    const texte = document.createElement('p');
    texte.style.margin = '0';
    texte.textContent = 'Affichage 3D interrompu. Il se rétablit…';
    avis.append(texte);
    conteneur.append(avis);
    tAvis = setTimeout(() => {
      texte.textContent = 'L\'affichage 3D ne revient pas.';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sm-btn primaire';
      b.textContent = 'Recharger';
      b.addEventListener('click', () => location.reload());
      avis?.append(b);
    }, 4000);
  };
  const surRetour = () => {
    perdu = false;
    clearTimeout(tAvis);
    avis?.remove();
    avis = null;
    faireReflets();
    reveiller();
    tDessin = tMesure = 0;
    dernier = performance.now();
  };
  renderer.domElement.addEventListener('webglcontextlost', surPerte);
  renderer.domElement.addEventListener('webglcontextrestored', surRetour);

  // Allègement automatique : si les images restent lentes (plus de 40 ms en moyenne sur 1,5 s, moins de 25 images
  // par seconde), on allège par paliers, un à la fois : rapport de pixels 1,25, puis 1, puis sans occlusion ambiante
  // (GTAO, le plus lourd du post-traitement), puis ombres plus grossières. En mode Automatique seulement, deux paliers
  // de plus : moitié moins de particules (poussière, boue, gouttes), puis, sur téléphone, 30 images par seconde au
  // plus. Le nombre de lumières ne change jamais en cours de route (tous les matériaux seraient recompilés).
  // Dans la moyenne, une image compte au plus 0,25 s (un arrêt isolé, comme l'arrivée d'un objet, ne fait pas baisser
  // la qualité) ; on attend 2,5 s après l'apparition de la scène et 1 s après chaque palier.
  // Remontée (mode Automatique seulement) : si les images restent rapides (moins de 20 ms en moyenne sur 8 s), le
  // dernier palier est défait. Pour ne pas osciller, une rechute moins de 20 s après une remontée double l'attente
  // de la remontée suivante ; après trois rechutes, on ne remonte plus. (Seuils : valeurs non validées.)
  // Mesure : temps entre une image dessinée et l'appel suivant du navigateur. Sans plafond, c'est l'intervalle entre
  // deux images ; avec le plafond de 30 images/s, c'est le vrai coût d'une image (la remontée reste possible).
  let facteurParticules = 1; // part des particules émises (1 : toutes)
  let plafondPalier = false, batterieFaible = false; // 30 images/s au plus
  const dprDepart = renderer.getPixelRatio();
  const paliers = [
    { faire: () => renderer.getPixelRatio() > 1.26 && (renderer.setPixelRatio(1.25), redimensionner(), true),
      defaire: () => (renderer.setPixelRatio(dprDepart), redimensionner()) },
    { faire: () => renderer.getPixelRatio() > 1.01 && (renderer.setPixelRatio(1), redimensionner(), true),
      defaire: () => (renderer.setPixelRatio(Math.min(dprDepart, 1.25)), redimensionner()) },
    { faire: () => !!gtao?.enabled && ((gtao.enabled = false), true), defaire: () => { gtao.enabled = true; } },
    { faire: () => projecteur.castShadow && projecteur.shadow.mapSize.x > 1024 && (ombre(1024), true),
      defaire: () => ombre(qualite.carte) },
  ];
  if (qualite.auto) {
    paliers.push({ faire: () => facteurParticules > 0.5 && ((facteurParticules = 0.5), true), defaire: () => { facteurParticules = 1; } });
    if (qualite.appareil === 'telephone') paliers.push({ faire: () => !plafondPalier && ((plafondPalier = true), true), defaire: () => { plafondPalier = false; } });
  }
  function ombre(n) { projecteur.shadow.mapSize.set(n, n); projecteur.shadow.map?.dispose(); projecteur.shadow.map = null; ombreTour = false; }
  const allege = {
    palier: 0, faits: [], sens: null, attente: 2.5, duree: 0, somme: 0, n: 0,
    haut: { duree: 0, somme: 0, n: 0 }, rechutes: 0, depuisRemontee: Infinity, ips: null,
  };
  const compte = { images: 0, duree: 0 }; // images réellement dessinées (images/s moyen, pour les essais)
  // mesure : coût de la dernière image (s) ; ecoule : temps écoulé depuis la mesure précédente (s)
  function adapter(mesure, ecoule) {
    allege.depuisRemontee += ecoule;
    if (allege.attente > 0) { allege.attente -= ecoule; return; }
    const x = Math.min(mesure, 0.25);
    // descente
    if (allege.palier < paliers.length) {
      allege.duree += ecoule; allege.somme += x; allege.n++;
      if (allege.duree >= 1.5) {
        const moyenne = allege.somme / allege.n;
        allege.duree = 0; allege.somme = 0; allege.n = 0;
        if (moyenne > 0.04) {
          let i = allege.palier;
          while (i < paliers.length && !paliers[i].faire()) i++; // palier sans effet ici : le suivant
          allege.palier = Math.min(paliers.length, i + 1);
          if (i < paliers.length) {
            allege.faits.push(i);
            allege.sens = 'baisse';
            if (allege.depuisRemontee < 20) allege.rechutes++;
          }
          allege.attente = 1;
          allege.haut.duree = 0; allege.haut.somme = 0; allege.haut.n = 0;
          return;
        }
      }
    }
    // remontée (mode Automatique)
    if (!qualite.auto || !allege.faits.length || allege.rechutes >= 3) return;
    const H = allege.haut;
    H.duree += ecoule; H.somme += x; H.n++;
    if (H.duree < 8 * 2 ** allege.rechutes) return;
    const moyenne = H.somme / H.n;
    H.duree = 0; H.somme = 0; H.n = 0;
    if (moyenne >= 0.02) return;
    const i = allege.faits.pop();
    paliers[i].defaire();
    allege.palier = i;
    allege.sens = 'hausse';
    allege.depuisRemontee = 0;
    allege.attente = 1;
    allege.duree = 0; allege.somme = 0; allege.n = 0;
  }

  // Économie : batterie faible (moins de 20 %) et appareil non branché → 30 images par seconde au plus, avec une
  // note dans Réglages. (Page cachée : rien n'est dessiné, voir image().)
  const arreterBatterie = surveillerBatterie((faible) => { batterieFaible = faible; noteEconomie(faible); });

  function image(now) {
    if (!enCours) return;
    requestAnimationFrame(image);
    // page cachée, ou préparation de l'affichage (compilation sous l'écran de chargement) : rien n'est dessiné
    if (document.hidden || prepare || perdu) { dernier = now; tDessin = tMesure = 0; return; }
    // au repos : l'état n'est relu que 10 fois par seconde (sauf coupe ouverte : elle garde son rythme)
    if (repos && !coupeOuverte() && now - tRelu < REPOS.relire) return;
    tRelu = now;
    // mesure pour l'allègement : temps écoulé depuis la dernière image dessinée (voir adapter())
    if (tDessin) {
      adapter(Math.max(0, (now - tDessin) / 1000), tMesure ? Math.max(0, (now - tMesure) / 1000) : 0);
      tDessin = 0; tMesure = now;
    }
    // plafond de 30 images/s (batterie faible, ou dernier palier d'allègement sur téléphone) : image sautée
    if ((plafondPalier || batterieFaible) && now - dernier < 1000 / 30 - 4) return;
    // (jamais négatif : l'heure donnée à l'image peut précéder dernier, pris avec performance.now() après une longue
    // préparation ; un pas négatif faisait tourner la broche et couler l'eau à l'envers au démarrage d'un ordi lent)
    const brut = Math.max(0, (now - dernier) / 1000);
    const dt = Math.min(0.1, brut);
    dernier = now;
    horloge.t += dt;
    if (!fige(now)) horloge.pose += dt;
    for (const f of majs) f(dt, horloge.pose);
    majClavier(dt, majRapide);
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
    borner(camera.position);
    // Rien n'a changé depuis la dernière image, ou coupe agrandie devant la vue (10 images/s suffisent dans ses marges).
    if (vueCachee() ? now - tVu < 100 : !aDessiner(now)) { tDessin = tMesure = 0; return; }
    tVu = now;
    // Tremblement (marteau, moteur) : petit décalage aléatoire de la caméra, retiré après le rendu.
    if (tremble > 0) {
      decalage.set((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(tremble);
      camera.position.add(decalage);
    }
    rendre(dt);
    if (tremble > 0) camera.position.sub(decalage);
    tDessin = now;
    if (repos || vueCachee()) { tDessin = tMesure = 0; return; } // image isolée : sa durée ne dit rien de la vitesse
    compte.images++; compte.duree += brut;
    if (compte.duree >= 2) { allege.ips = compte.images / compte.duree; compte.images = 0; compte.duree = 0; }
  }
  redimensionner();
  ro.observe(conteneur);
  requestAnimationFrame(image);

  return {
    renderer, scene, camera, controls, projecteur, appoint, hemi,
    allerA,
    suivre(f) { suivre = f; reveiller(); },
    /** f() appelée quand on se déplace au clavier. */
    surDeplacement(f) { surDeplacement = f; },
    trembler(a) { tremble = calme.matches ? 0 : a; },
    /** Image PNG de la vue 3D seule (sans l'interface) : rendue puis lue dans la même tâche (tampon WebGL). */
    capturer() {
      rendre(0);
      return renderer.domElement.toDataURL('image/png');
    },
    limiter(L) { limites = L; },
    surImage(f) { majs.add(f); return () => majs.delete(f); },
    /** Prépare l'affichage. Sans objet : toute la scène, avant de la montrer (sous l'écran de chargement) : les
     *  matériaux se compilent en parallèle quand le navigateur le permet, rien n'est dessiné pendant ce temps, puis
     *  une image est rendue (textures envoyées à la carte graphique, ombres et post-traitement prêts). Avec un objet
     *  (o) pas encore dans la scène : ses matériaux, avec les lumières de la scène, et ses textures, pour qu'il
     *  apparaisse sans arrêter l'image. Sans effet visible si le navigateur ne compile pas en parallèle (compilé au
     *  premier rendu). */
    async preparer(o = null) {
      if (o) {
        // (synchrone, avant toute attente : l'appelant change la scène juste après l'appel, voir personnage.js)
        let compile = null;
        try {
          prechaufferObjet(o);
          compile = surCible(() => renderer.compileAsync(o, camera, scene));
        } catch { /* compilé au premier rendu */ }
        try { await compile; } catch { /* compilé au premier rendu */ }
        // ses textures (parties visibles) envoyées à la carte graphique avant son arrivée, par petits paquets (tâches
        // de 8 ms au plus, valeur non validée) : l'image où il apparaît n'a plus à les envoyer toutes d'un coup
        const tex = new Set();
        o.traverseVisible((m) => { for (const mat of [].concat(m.material || [])) for (const v of Object.values(mat)) if (v?.isTexture) tex.add(v); });
        let t0 = performance.now();
        for (const t of tex) {
          if (performance.now() - t0 > 8) {
            await new Promise((r) => setTimeout(r, 0));
            if (!enCours) return;
            t0 = performance.now();
          }
          try { renderer.initTexture(t); } catch { /* envoyée au premier rendu */ }
        }
        return;
      }
      prepare = true;
      try { await surCible(() => renderer.compileAsync(scene, camera)); } catch { /* compilé au premier rendu */ }
      if (!enCours) return;
      try { rendre(0); } catch { /* l'image suivante réessaie */ }
      prepare = false;
      reveiller();
      dernier = performance.now();
      allege.attente = 2.5; allege.duree = 0; allege.somme = 0; allege.n = 0;
      allege.haut.duree = 0; allege.haut.somme = 0; allege.haut.n = 0;
      tDessin = tMesure = 0; compte.images = 0; compte.duree = 0;
    },
    /** Branche l'allègement sur les particules (fx de particules.js) : au palier « particules », une émission sur
     *  deux est gardée (le reste est reporté, rien ne s'arrête net). → fx. */
    particules(fx) {
      const emettre = fx.emettre;
      let reste = 0;
      fx.emettre = (s, k, ...a) => {
        if (facteurParticules >= 1) return emettre(s, k, ...a);
        reste += k * facteurParticules;
        const n = Math.floor(reste);
        reste -= n;
        if (n > 0) emettre(s, n, ...a);
      };
      return fx;
    },
    /** État de l'allègement automatique (essais). */
    get allegement() {
      return {
        palier: allege.palier, paliers: paliers.length, sens: allege.sens, faits: allege.faits.slice(),
        ips: allege.ips === null ? null : Math.round(allege.ips * 10) / 10, rechutes: allege.rechutes, auto: qualite.auto,
        dpr: renderer.getPixelRatio(), gtao: gtao ? gtao.enabled : null, ombre: projecteur.shadow.mapSize.x,
        particules: facteurParticules, plafond: plafondPalier || batterieFaible ? 30 : null, batterieFaible, repos,
      };
    },
    detruire() {
      enCours = false;
      arreterBatterie();
      noteEconomie(false);
      ro.disconnect();
      controls.dispose();
      window.removeEventListener('keydown', toucheBas, true);
      window.removeEventListener('keyup', toucheHaut, true);
      window.removeEventListener('blur', toutLacher);
      window.removeEventListener('keydown', suivreMaj);
      window.removeEventListener('keyup', suivreMaj);
      renderer.domElement.removeEventListener('wheel', molette);
      window.removeEventListener('click', agir, true);
      window.removeEventListener('keydown', agir, true);
      ecranSim?.removeEventListener('sim:pret', surPret);
      for (const g of GESTES) window.removeEventListener(g, reveiller, { capture: true });
      renderer.domElement.removeEventListener('webglcontextlost', surPerte);
      renderer.domElement.removeEventListener('webglcontextrestored', surRetour);
      clearTimeout(tAvis);
      avis?.remove();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        for (const m of [].concat(o.material || [])) {
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture) u.value.dispose();
          m.dispose?.();
        }
        o.skeleton?.dispose?.();
        if (o.isLight || o.isInstancedMesh) o.dispose?.(); // carte d'ombre, matrices des copies
      });
      for (const p of composer?.passes || []) p.dispose?.();
      composer?.dispose?.();
      cible1?.dispose();
      matPrep?.dispose();
      reflets.dispose();
      renderer.dispose();
      // le contexte est rendu au navigateur tout de suite : sans cela, chaque simulation ouverte (ou changement de
      // qualité) en gardait un, et le navigateur coupe les plus vieux au-delà de 16 (moins sur téléphone)
      renderer.forceContextLoss();
      majs.clear();
      suivre = surDeplacement = null;
      renderer.domElement.remove();
    },
  };
}
