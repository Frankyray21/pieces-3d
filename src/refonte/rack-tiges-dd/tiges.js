// Tige de forage NQ de 3 m, usagée (photos des étapes 13 et 14) : tube d'acier gras au trait de lumière net sur toute sa
// longueur, ocre poli, rouille ou gris-bleu selon la tige, marques de mors en hélice sur quelques-unes, bout fileté mâle
// clair en bas, emboîture ouverte, chanfreinée et filetée en haut. Quatorze sortes de tiges se partagent quatre cartes ; la
// teinte est dans les sommets, pour que les bouts usinés restent clairs quelle que soit la couleur du tube.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NQ } from '../../models/rack-tiges-dd/support.js';

const NAVIGATEUR = typeof document !== 'undefined';
const R = NQ.od / 2, RI = NQ.id / 2, L = NQ.len;
export const R_BOUT = R - 0.0034; // rayon du bout fileté, qui porte au sol
const FILET = 0.042, NT = 24;
const hz = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
const mod = (a, n) => ((a % n) + n) % n;
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Sortes de tiges : carte, clarté du tube (rouge, vert, bleu), usure du bout. Relevé sur la photo de l'étape 13 : une
// dizaine de tubes ocre ou brun poli, autant de rouille sombre, deux ou trois gris-bleu, quatre marqués en hélice.
const SORTES = [
  ['ocre', 1, 0.98, 0.94], ['ocre', 0.78, 0.74, 0.68], ['ocre', 1.22, 1.2, 1.16], ['ocre', 0.62, 0.6, 0.58],
  ['helice', 1.08, 1.04, 0.98], ['helice', 0.8, 0.77, 0.74], ['helice', 1.28, 1.2, 1.12],
  ['rouille', 1, 0.96, 0.94], ['rouille', 1.5, 1.36, 1.26], ['rouille', 0.74, 0.76, 0.8], ['rouille', 1.2, 1.26, 1.36],
  ['bleu', 1, 1, 1], ['bleu', 0.68, 0.72, 0.78], ['bleu', 1.3, 1.3, 1.28],
];
// Tirage : les gris-bleu sont rares, comme sur la photo.
const TIRAGE = [0, 7, 1, 4, 8, 2, 9, 5, 0, 10, 11, 3, 7, 6, 1, 8, 12, 2, 4, 9, 13, 10];

/** Révolution du profil [rayon, hauteur] ; du, sens : place et sens de la carte ; teinte(sin a, hauteur) : clarté par sommet. */
function tour(prof, n, du, sens, teinte) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = -(r1 - r0) / l, b = pos.length / 3;
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      pos.push(r0 * s, y0, r0 * c, r1 * s, y1, r1 * c); nor.push(nr * s, ny, nr * c, nr * s, ny, nr * c); col.push(...teinte(s, y0), ...teinte(s, y1));
      for (const y of [y0, y1]) uv.push(j / n + du, sens > 0 ? y / L + 0.5 : 0.5 - y / L);
    }
    for (let j = 0; j < n; j++) { const a = b + j * 2; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
const MOYENNE = { ocre: [0.148, 0.102, 0.069], helice: [0.148, 0.102, 0.069], rouille: [0.076, 0.044, 0.029], bleu: [0.058, 0.07, 0.08] }; // clarté moyenne des cartes
const formes = new Map();
/** cote : flanc tourné vers le vide (−1 gauche, 1 droite, 0 aucun), où rien ne frotte ni ne retient la graisse. */
function forme(k, cote) {
  const cle = k * 3 + cote + 1;
  if (!formes.has(cle)) {
    const [genre, ...ton] = SORTES[k], h = L / 2, du = k * 0.371, sens = k % 2 ? 1 : -1, m = MOYENNE[genre];
    // Graisse et poussière tassées le long des lignes de contact avec les tiges voisines (étape 14 : la graisse les colle) ;
    // poli par les mains et les mors en haut, rouille sombre vers le pied (photo de l'étape 13).
    const bas = 0.52 + 0.2 * hz(k, 17), corps = (s, y) => {
      const c = (s > 0 ? cote > 0 : cote < 0) ? 0 : doux(0.72, 0.99, Math.abs(s)), p = doux(0.62, 0, y / L + 0.5), q = (1 - 0.72 * c) * (1 - bas * p) * 0.98;
      return ton.map((t, i) => t * q * [1, 0.97, 0.93][i] ** (c * 2) * [1.06, 0.93, 0.88][i] ** p);
    };
    // Bouts usinés : acier clair, à peine teinté par la graisse ; l'usure varie d'une tige à l'autre.
    const net = 0.74 + 0.3 * hz(k, 61), clair = () => [0.29, 0.305, 0.305].map((v, i) => (v * net) / m[i]), ombre = () => m.map((v) => 0.022 / v);
    const f = [[RI, -h], [R_BOUT - 0.001, -h], [R_BOUT, -h + 0.002]];
    for (let i = 0; i < 5; i++) f.push([R_BOUT, -h + 0.006 + i * 0.0072], [R_BOUT - 0.0013, -h + 0.0085 + i * 0.0072]);
    f.push([R_BOUT, -h + FILET - 0.002], [R_BOUT, -h + FILET], [R, -h + FILET]);
    const haut = [[R, h - 0.0045], [R - 0.0022, h], [RI + 0.0022, h], [RI + 0.0012, h - 0.003]];
    const taraud = [[RI + 0.0012, h - 0.003], ...Array.from({ length: 5 }, (_, i) => [[RI + 0.0021, h - 0.006 - i * 0.0076], [RI + 0.0004, h - 0.0095 - i * 0.0076]]).flat(), [RI + 0.0012, h - 0.045], [RI, h - 0.045]];
    const g = mergeGeometries([
      tour([-h + FILET, -0.42 * L, -0.3 * L, -0.12 * L, 0.12 * L, h - 0.0045].map((y) => [R, y]), NT, du, sens, corps), tour([[RI, h - 0.045], [RI, -h]], 14, du, sens, ombre),
      tour(f, NT, du, sens, clair), tour(haut, NT, du, sens, clair), tour(taraud, 20, du, sens, () => clair().map((v) => v * 0.55)),
    ], false);
    g.userData.edgeAngle = 80;
    formes.set(cle, g);
  }
  return formes.get(cle);
}

// ------------------------------------------------------------------ cartes
const W = 256, H = 1024, TAB = Float32Array.from({ length: 4096 }, (_, i) => hz(i * 0.731, i * 1.37 + 3));
/** Bruit périodique sur le tube : nu cases au tour (22 cm), nv sur la longueur (3 m) ; nv ≈ 13 nu donne des taches rondes. */
function bruit(u, v, nu, nv, g) {
  const x = u * nu, y = v * nv, i = Math.floor(x), j = Math.floor(y), a = doux(0, 1, x - i), b = doux(0, 1, y - j);
  const at = (p, q) => TAB[(mod(p, nu) * 73 + mod(q, nv) * 151 + g * 977) & 4095];
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
const taches = (u, v, nu, g, l = 13) => (bruit(u, v, nu, Math.round(nu * l), g) + 0.55 * bruit(u, v, nu * 2, Math.round(nu * 2 * l), g + 1) + 0.3 * bruit(u, v, nu * 4, Math.round(nu * 4 * l), g + 2)) / 1.85;
const mel = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// [fond, plages foncées, plages claires] : relevés sur les photos des étapes 13 et 14.
const TEINTES = { ocre: [[108, 90, 73], [80, 62, 48], [134, 119, 101]], rouille: [[79, 58, 47], [56, 40, 32], [105, 82, 66]], bleu: [[68, 75, 80], [48, 54, 59], [100, 106, 110]] };
const PAS_HELICE = L / 26; // marque des mors : une hélice de 11,5 cm de pas
const cartes = new Map();
function carte(genre) {
  if (!NAVIGATEUR) return null;
  if (cartes.has(genre)) return cartes.get(genre);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(W, H), base = genre === 'helice' ? 'ocre' : genre, [fond, sombre, clair] = TEINTES[base], n0 = { ocre: 1, helice: 5, rouille: 9, bleu: 13 }[genre];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / W, v = 1 - j / H, a = taches(u, v, 2, n0, 4), b = taches(u, v, 5, n0 + 20, 6), f = bruit(u, v, 40, 520, n0 + 40), long = bruit(u, v, 1, 7, n0 + 60);
    let q = mel(fond, sombre, 0.6 * doux(0.48, 0.76, a) + 0.3 * doux(0.52, 0.8, b));
    q = mel(q, clair, 0.6 * doux(0.52, 0.3, a) * doux(0.42, 0.7, b) + 0.22 * (long - 0.5));
    if (base === 'bleu') q = mel(q, [98, 70, 52], 0.5 * doux(0.62, 0.76, b) * doux(0.4, 0.6, a)); // rouille naissante
    else q = mel(q, base === 'ocre' ? [94, 62, 44] : [92, 57, 41], 0.42 * doux(0.56, 0.78, taches(u, v, 3, n0 + 80, 5)));
    if (genre === 'helice') { // bande polie par les mors, qui tourne autour du tube
      const p = v * L / PAS_HELICE - u, d = Math.abs(p - Math.floor(p) - 0.5) * 2, zone = doux(0.3, 0.52, bruit(u, v, 1, 5, 71) + 0.12);
      q = mel(q, [176, 156, 131], 0.55 * zone * doux(0.62, 0.95, d + 0.2 * (b - 0.5))); q = mel(q, sombre, 0.3 * zone * doux(0.5, 0.15, d));
    }
    const k = 0.93 + 0.14 * f; im.data.set([q[0] * k, q[1] * k, q[2] * k, 255], (j * W + i) * 4);
  }
  g.putImageData(im, 0, 0);
  // Petits éclats clairs semés sans ordre (photo de l'étape 13), rayures courtes en travers, points de rouille.
  let k = n0 * 100; const r = () => hz(++k, n0), ml = H / 3000, mm = W / 220;
  for (let i = 0; i < 150; i++) { const x = r() * W, y = r() * H, d = 0.5 + 2.6 * r() ** 4; g.fillStyle = r() < 0.55 ? `rgba(236,230,218,${0.3 + 0.5 * r()})` : `rgba(52,36,28,${0.3 + 0.4 * r()})`; g.beginPath(); g.ellipse(x, y, d * mm, d * ml * (1 + 1.5 * r()), 0, 0, 7); g.fill(); }
  for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * H, l = (6 + 40 * r() ** 2) * mm; g.strokeStyle = r() < 0.5 ? `rgba(230,222,208,${0.12 + 0.2 * r()})` : `rgba(50,38,32,${0.12 + 0.2 * r()})`; g.lineWidth = 0.5 + 0.5 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 14 * ml); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  cartes.set(genre, t);
  return t;
}
let gras = null;
/** Film de graisse (rouge) et grain du métal (vert) : lustre presque égal, un peu éteint par la poussière. */
function lustre() {
  if (!NAVIGATEUR || gras) return gras;
  const c = document.createElement('canvas'), w = 64, h = 512; c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = taches(i / w, 1 - j / h, 2, 150, 4); im.data.set([255 * (0.97 - 0.35 * doux(0.5, 0.8, a)), 255 * (0.84 + 0.14 * doux(0.5, 0.75, a)), 0, 255], (j * w + i) * 4); }
  g.putImageData(im, 0, 0);
  gras = new THREE.CanvasTexture(c); gras.wrapS = gras.wrapT = THREE.RepeatWrapping; gras.anisotropy = 4;
  return gras;
}

// ------------------------------------------------------------------ reflets
let studio = null;
/**
 * Studio propre aux tubes : une rampe debout du côté de la clé, une plus faible en face, murs sombres. Les rampes du site
 * sont au plafond : un cylindre presque debout ne les renvoie pas vers l'œil, et il restait mat comme une planche.
 */
function rampes() {
  if (studio) return studio;
  const w = 256, h = 128, d = new Uint16Array(w * h * 4), demi = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const az = (i + 0.5) / w * 360 - 180, el = (j + 0.5) / h * 180 - 90, haut = doux(-88, -40, el) * doux(88, 60, el), b = (c, l, f) => { let e = Math.abs(az - c); e = Math.min(e, 360 - e); return doux(l / 2 + f, l / 2, e) * haut; };
    const l = 0.1 + 0.08 * doux(-20, 70, el) + 15 * b(40, 5, 3) + 0.4 * b(20, 60, 40) + 2.4 * b(-72, 8, 6) + 1 * b(128, 10, 8), t = b(-72, 40, 30) * 0.12;
    d.set([demi(l * (1 - t)), demi(l), demi(l * (1 + t)), demi(1)], (j * w + i) * 4);
  }
  studio = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  studio.mapping = THREE.EquirectangularReflectionMapping; studio.colorSpace = THREE.LinearSRGBColorSpace;
  studio.minFilter = studio.magFilter = THREE.LinearFilter; studio.wrapS = THREE.RepeatWrapping; studio.needsUpdate = true;
  return studio;
}
const mats = new Map();
function matiere(genre) {
  if (!mats.has(genre)) {
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: carte(genre), metalness: genre === 'bleu' ? 0.7 : 0.45, roughness: 0.5, roughnessMap: lustre(), clearcoat: 1, clearcoatMap: lustre(), clearcoatRoughness: 0.15, envMap: rampes(), envMapIntensity: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    m.name = `rackn-tige-${genre}`; mats.set(genre, m);
  }
  return mats.get(genre);
}
/** Le studio des tubes tourne avec la caméra, comme celui du site (y compris pour les copies de matière au survol). */
const suivre = (_r, scene, _c, _g, m) => { if (m.envMapRotation && scene.environmentRotation) m.envMapRotation.copy(scene.environmentRotation); };

/** Tige de la rangée k, colonne c ; dehors : elle est au bord du paquet (dessinée avant celles qu'elle cache). */
export function tige(k, c) {
  const s = TIRAGE[Math.floor(hz(k * 1.7 + 2, c * 2.3 + 11) * TIRAGE.length)], flanc = c === 0 ? -1 : c === NQ.cols - 1 ? 1 : 0;
  const m = new THREE.Mesh(forme(s, flanc), matiere(SORTES[s][0]));
  m.onBeforeRender = suivre;
  if (k === 0 || k === NQ.rows - 1 || flanc) m.renderOrder = -0.5;
  const g = new THREE.Group();
  g.add(m);
  return g;
}
