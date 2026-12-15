// Cubex MRI 5200, unité MRI 2500 : détails vus sur les photos de la machine et absents du modèle de type
// (docs/unites/cubex5200-2500.md). Repère de la vue d'ensemble F04 : X vers l'avant (mât), Y vers le haut, +Z à droite.
//   - cage arrière en tôle perforée (au lieu du treillis soudé du panier) et coffret électrique à voyants verts dedans ;
//   - boyaux enroulés pendus à des crochets sur les flancs de la cage (bleu à droite, crème à gauche) ;
//   - silencieux d'air sur son tuyau vertical, côté gauche, avec boyau tressé et manomètre ;
//   - banc de leviers manuels (ROTATION, FAST FEED, WATER PUMP, CENTRALIZER, AIR, SLIP PLATE, FEED), côté droit.
import * as THREE from 'three';
import { KIT } from '../cubex-mri-5200/tank.js';

import { mat } from '../../viewer/materials.js';

const { V3, xf, aim, box, cyl, revolve, hex, bag } = KIT;

// Matières propres à l'unité : boyau bleu (caoutchouc), voyants verts allumés.
let HOSE_BLEU = null, LED = null;
const hoseBleu = () => {
  if (!HOSE_BLEU) { HOSE_BLEU = mat('hose').clone(); HOSE_BLEU.color.setHex(0x2f5f9a); HOSE_BLEU.name = 'hoseBleu'; }
  return HOSE_BLEU;
};
const led = () => {
  if (!LED) { LED = new THREE.MeshStandardMaterial({ color: 0x1f8a3a, emissive: 0x22ff55, emissiveIntensity: 1.2, roughness: 0.3 }); LED.name = 'led'; }
  return LED;
};

// Panier arrière du modèle de type (general.js, BK) : cadre de x0 à x1, ridelles à ±z, du plancher y0 au haut y1.
const BK = { x0: -2.86, x1: -2.27, z: 0.66, y0: 0.42, y1: 1.5, t: 0.05 };

/**
 * Tôle perforée à trous oblongs dans un plan : bandes et barrettes laissant des fentes de 40 × 12 mm.
 * u, v : vecteurs unitaires du plan (u le long des fentes) ; o : coin ; L, H : dimensions selon u et v.
 */
function tolePerforee(B, o, u, v, L, H, m = 'red') {
  const O = V3(o), U = V3(u), Vv = V3(v), N = new THREE.Vector3().crossVectors(U, Vv);
  const pas = 0.026, fente = 0.012, col = 0.056, bout = 0.016;
  const pose = (g, a, b) => {
    const M = new THREE.Matrix4().makeBasis(U, Vv, N).setPosition(O.clone().addScaledVector(U, a).addScaledVector(Vv, b));
    B.add(m, g.applyMatrix4(M));
  };
  const nv = Math.floor(H / pas);
  // Bandes pleines entre les rangées de fentes.
  for (let i = 0; i <= nv; i++) pose(box(L, pas - fente, 0.002), L / 2, Math.min(H, i * pas) + (i === nv ? -(pas - fente) / 2 : (pas - fente) / 2));
  // Barrettes entre les fentes d'une rangée (rangées décalées d'une demi-colonne).
  for (let i = 0; i < nv; i++) {
    const y = i * pas + (pas - fente) + fente / 2;
    for (let a = (i % 2 ? col / 2 : 0); a <= L + 1e-6; a += col) pose(box(Math.min(bout, L), fente, 0.002), Math.min(L - bout / 2, Math.max(bout / 2, a)), y);
  }
}

/** Boyau enroulé pendu à un crochet : boucles ovales sous le point d'accroche, sur un plan de normale n (±Z). */
function rouleau(B, crochet, s, { rx = 0.26, ry = 0.36, tours = 3, r = 0.013, m = 'hose', ep = 0.03 }) {
  const C = V3(crochet);
  const pts = [];
  const n = tours * 40;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / 40) * Math.PI * 2;
    // Boucle qui pend : haut de chaque boucle sur le crochet, ovale vers le bas, spires écartées en Z.
    const k = 1 + 0.12 * (i / n) * Math.sin(i * 0.31); // spires inégales, comme un boyau roulé à la main
    pts.push(new THREE.Vector3(C.x + Math.sin(a) * rx * k, C.y - ry * k + Math.cos(a) * ry * k, C.z + s * (0.03 + (i / n) * ep)));
  }
  // Bouts du boyau : ils sortent du bas du rouleau et pendent un peu, côte à côte.
  const p0 = pts[0], p1 = pts[pts.length - 1];
  const debut = [p0.clone().add(new THREE.Vector3(-0.02, -0.55, 0)), p0.clone().add(new THREE.Vector3(-0.03, -0.35, 0))];
  const fin = [p1.clone().add(new THREE.Vector3(0.03, -0.35, 0)), p1.clone().add(new THREE.Vector3(0.04, -0.55, 0))];
  const courbe = new THREE.CatmullRomCurve3([...debut, ...pts, ...fin], false, 'centripetal');
  B.soft(m, new THREE.TubeGeometry(courbe, 600, r, 10, false));
  // Crochet : plat soudé au cadre, bec relevé.
  B.add('red', xf(box(0.04, 0.012, 0.09, 0.002), [C.x, C.y + 0.012, C.z + s * 0.035]));
  B.add('red', xf(box(0.04, 0.05, 0.012, 0.002), [C.x, C.y + 0.03, C.z + s * 0.08]));
}

/** 11 — Cage arrière : tôle perforée sur les trois faces du panier, coffret électrique dedans, rouleaux de boyaux. */
export function cageArriere() {
  const B = bag();
  const { x0, x1, z: bz, y0, y1, t } = BK;
  const H = y1 - y0 - 2 * t;
  for (const s of [1, -1]) {
    const z = s * (bz - t / 2) + s * 0.028;
    tolePerforee(B, [x0 + t, y0 + t, z], [1, 0, 0], [0, 1, 0], x1 - x0 - 2 * t, H);
  }
  tolePerforee(B, [x0 - 0.002, y0 + t, -bz + t], [0, 0, 1], [0, 1, 0], 2 * bz - 2 * t, H);
  // Coffret électrique gris dans la cage, voyants verts sur ses flancs (vus à travers la tôle sur les photos).
  const cx = (x0 + x1) / 2 + 0.02, cw = 0.36, ch = 0.72, cd = 0.9;
  B.add('lightGrey', xf(box(cw, ch, cd, 0.01), [cx, y0 + 0.02 + ch / 2, 0]));
  for (const s of [1, -1]) {
    for (let k = 0; k < 4; k++) B.add(led(), xf(cyl(0.008, 0.012, { seg: 12 }), [cx - 0.09 + k * 0.05, y0 + 0.5, s * (cd / 2 + 0.004)], [Math.PI / 2, 0, 0]));
    B.add('black', xf(box(0.16, 0.1, 0.004), [cx, y0 + 0.62, s * (cd / 2 + 0.002)]));
  }
  // Boyau bleu enroulé à droite (photo de l'arrière droit), boyau crème à gauche (photo de l'arrière gauche).
  rouleau(B, [(x0 + x1) / 2 + 0.02, y1 - 0.06, bz + 0.03], 1, { m: hoseBleu(), r: 0.016, rx: 0.22, ry: 0.34 });
  rouleau(B, [(x0 + x1) / 2 + 0.05, y1 - 0.08, -bz - 0.03], -1, { m: 'cream', r: 0.024, rx: 0.24, ry: 0.36, tours: 2 });
  return B.group();
}

/** 12 — Silencieux d'air sur son tuyau vertical, côté gauche, boyau tressé et manomètre (photos de l'arrière gauche). */
export function silencieux(p = [-1.32, 1.0, -0.62]) {
  const B = bag();
  const [x, y, z] = p;
  const h = 0.62;
  B.add('steel', xf(cyl(0.024, h, { seg: 16 }), [x, y + h / 2, z]));
  // Té moulé, union et raccords six-pans le long du tuyau.
  B.add('brass', xf(box(0.07, 0.08, 0.06, 0.006), [x, y + 0.3, z]));
  for (const yy of [y + 0.18, y + 0.42, y + 0.5]) B.add('steel', xf(hex(0.06, 0.03), [yy === y + 0.18 ? x : x, yy, z]));
  // Silencieux : cylindre à couvercle, posé au bout du tuyau.
  B.add('grey', xf(revolve([[0, 0], [0.085, 0], [0.09, 0.01], [0.09, 0.13], [0.084, 0.14], [0, 0.14]], 32), [x, y + h, z]));
  B.add('steel', xf(cyl(0.03, 0.03, { seg: 16 }), [x, y + h - 0.01, z]));
  // Boyau tressé : du té vers l'arrière, en col de cygne, jusqu'à un coude à manomètre.
  const a = V3([x - 0.035, y + 0.3, z]), b = V3([x - 0.34, y + 0.26, z + 0.08]);
  const courbe = new THREE.CatmullRomCurve3([a, a.clone().add(V3([-0.06, 0.02, 0])), V3([x - 0.2, y - 0.12, z + 0.04]), V3([x - 0.33, y + 0.02, z + 0.07]), b]);
  B.soft('steel', new THREE.TubeGeometry(courbe, 60, 0.026, 12, false));
  B.add('steel', xf(cyl(0.03, 0.1, { seg: 16 }), [b.x, b.y + 0.05, b.z]));
  B.add('chrome', xf(cyl(0.045, 0.025, { seg: 24 }), [b.x, b.y + 0.06, b.z + 0.04], [Math.PI / 2, 0, 0]));
  B.add('white', xf(cyl(0.04, 0.002, { seg: 24 }), [b.x, b.y + 0.06, b.z + 0.054], [Math.PI / 2, 0, 0]));
  return B.group();
}

const LEVIERS = ['ROTATION', 'FAST FEED', 'WATER PUMP', 'CENTRALIZER', 'AIR', 'SLIP PLATE', 'FEED'];

/** 13 — Banc de leviers manuels, côté droit sous le toit (photo du banc) : plaque rouge, sept leviers, plaquettes. */
export function bancLeviers(p = [-0.2, 1.0, 0.43]) {
  const B = bag();
  const [x, y, z] = p;
  const pas = 0.075, n = LEVIERS.length, h = n * pas + 0.06;
  B.add('red', xf(box(0.16, h, 0.008, 0.002), [x, y + h / 2, z]));
  B.add('red', xf(box(0.16, 0.008, 0.12, 0.002), [x, y + h, z - 0.06]));
  for (let i = 0; i < n; i++) {
    const yy = y + h - 0.05 - i * pas;
    // Plaquette du nom (alu) au-dessus de la fente, fente sombre, levier incliné vers le bas et vers l'extérieur.
    B.add('steel', xf(box(0.1, 0.016, 0.003, 0.001), [x, yy + 0.02, z + 0.005]));
    B.add('black', xf(box(0.08, 0.018, 0.003), [x, yy - 0.006, z + 0.004]));
    const a = V3([x + 0.01, yy - 0.006, z]), d = V3([0.05, -0.35, 1]).normalize();
    const L = 0.24;
    B.add('steel', aim(cyl(0.006, L, { seg: 10 }), a.clone().addScaledVector(d, L / 2), d));
    B.add('rubber', aim(revolve([[0, 0], [0.014, 0], [0.016, 0.02], [0.016, 0.08], [0.012, 0.095], [0, 0.098]], 14), a.clone().addScaledVector(d, L - 0.01), d));
  }
  return B.group();
}

export const NOMS_LEVIERS = LEVIERS;

/**
 * Bloc de distribution (photo du banc de distributeurs) : barre d'acier rouillée posée en travers derrière le banc 20,
 * six boyaux qui descendent de sa face du dessous en faisceau serré, ceinturés d'un ruban noir, jusqu'au plancher ;
 * un gros boyau à côté.
 */
export function blocDistribution(p = [-1.24, 1.36, 0.36], flex) {
  const B = bag();
  const [x, y, z] = p;
  const L = 0.25, h = 0.075, e = 0.08;
  B.add('darkSteel', xf(box(L, h, e, 0.004), [x, y, z]));
  for (const dx of [-L / 2 + 0.03, L / 2 - 0.03]) B.add('steel', xf(hex(0.02, 0.01), [x + dx, y + h / 2 + 0.005, z]));
  const sol = 0.985;
  for (let i = 0; i < 6; i++) {
    const xa = x - 0.09 + i * 0.034;
    const a = [xa, y - h / 2, z + (i % 2 ? 0.012 : -0.012)];
    // Faisceau : les boyaux se resserrent vers le ruban (y ≈ 1,13) puis s'écartent un peu au plancher.
    const xr = x + 0.005 + (i - 2.5) * 0.011;
    const b = [xr + (i - 2.5) * 0.01, sol, z + 0.03];
    flex(B, a, [0, -1, 0], b, [0, 1, 0], [[xa, y - 0.1, a[2]], [xr, 1.13, z + 0.02 + (i % 2 ? 0.008 : -0.008)]], 0.0095, { k: 0.8, ends: [true, false] });
  }
  // Ruban noir autour du faisceau.
  B.add('black', xf(cyl(0.036, 0.04, { seg: 16 }), [x + 0.005, 1.13, z + 0.02]));
  // Gros boyau voisin (Ø 1 po) qui descend du dessous du bloc, côté arrière.
  flex(B, [x - L / 2 + 0.02, y - h / 2, z], [0, -1, 0], [x - L / 2 + 0.05, sol, z + 0.07], [0, 1, 0], [[x - L / 2 + 0.02, 1.15, z + 0.05]], 0.019, { k: 0.8, ends: [true, false] });
  return B.group();
}

/**
 * Étiquettes du fabricant sur la porte des deux boîtes de jonction du côté droit (photo de l'avant droit : plaque
 * blanche, logo rouge et lignes de texte noires). Texte non reproduit : bandes noires à sa place.
 * Boîtes 9 et 10 de F09 (floor.js, junctionBox) : centres en x = -0,59 et -0,93, porte à z = 0,67 ; une par boîte.
 */
export function etiquette(x) {
  const B = bag();
  {
    const y = 1.3, z = 0.6805; // porte : 0,6 + 0,07 + 0,008
    B.add('white', xf(box(0.17, 0.1, 0.002, 0.001), [x, y, z]));
    B.add('red', xf(box(0.05, 0.05, 0.002), [x - 0.05, y + 0.012, z + 0.0012]));
    B.add('white', xf(box(0.03, 0.012, 0.002), [x - 0.05, y + 0.012, z + 0.0022]));
    for (const [k, w] of [[0, 0.07], [1, 0.06], [2, 0.075]]) B.add('black', xf(box(w, 0.009, 0.002), [x + 0.035 - (0.075 - w) / 2, y + 0.025 - k * 0.02, z + 0.0012]));
    B.add('red', xf(box(0.15, 0.006, 0.002), [x, y - 0.038, z + 0.0012]));
  }
  return B.group();
}
