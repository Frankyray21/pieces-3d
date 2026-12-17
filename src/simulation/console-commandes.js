// Commandes du boîtier « CONSOLE SYSTEM » de la console de la STM-1500 (décor de la visite, equipement-stm.glb).
//
// À l'export de la visite, les boutons et les voyants du boîtier ont été réduits à quelques facettes : arrêt
// d'urgence en polyèdre, boutons à cinq ou six pans, voyants en petits octaèdres ; la face portait de longues rayures
// droites. Ici, à l'exécution (appelé par console-stm.js) :
//   - les triangles de ces boutons et voyants sont retirés des maillages du décor, repérés par leur matière et leur
//     place devant la face du boîtier (capuchons vert et bleu et faces « I » / « O » : par leur coin de texture) ;
//   - ils sont refaits en pièces tournées, rondes et lisses, aux places et aux cotes de la visite (disposition relevée
//     sur la photo terrain_29 de François) et avec l'aspect du modèle du catalogue (photo 60920,
//     src/models/stm1500-2873/console-system.js) : arrêt d'urgence (champignon rouge Ø 41 mm sur collerette noire),
//     START (vert, « I »), STOP (rouge, « O ») et RESET (bleu) à bague chromée, neuf voyants à bague chromée et
//     lentille bombée ;
//   - la face est redessinée (même disposition, mêmes libellés que la visite) avec une usure fine : petites rayures,
//     traces de doigts et crasse autour des boutons, crasse le long du cadre, peinture usée sur les arêtes.
// Voyants allumés comme dans la visite : POWER ON (blanc chaud) et PERMISSIVE TO OPERATE (vert). Leur lueur est une
// matière émissive (lentille, et halo sur la face) : aucune lumière ajoutée.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const ENCRE = '#16140d';
const CREME = '#efecaa'; // jaune pâle de la face (visite, relevé sur les photos de François)
// face du boîtier dans l'atlas de la visite : 384 × 496 px d'une image de 512 = 192 × 248 mm (0,5 mm par px)
const FACE = { l: 384, h: 496 };

// Disposition (visite, photo terrain_29) : fractions de la face, u vers la droite, v vers le bas.
// r : rayon extérieur (mm) ; rp : rayon de la tache de doigts (px de l'atlas)
export const BOUTONS = [
  { id: 'estop', u: 0.25, v: 0.235, nom: 'ESTOP', r: 20.5 },
  { id: 'start', u: 0.44, v: 0.235, nom: 'START', r: 15.2, couleur: '#1f7d3d', signe: 'I' },
  { id: 'stop', u: 0.62, v: 0.235, nom: 'STOP', r: 15.2, couleur: '#b3171d', signe: 'O' },
  { id: 'reset', u: 0.8, v: 0.235, nom: 'RESET', r: 15.2, couleur: '#1f4f9e' }, // bleu du réarmement (photo)
];
// [id, u, v, libellé, décalage du libellé (du, dv), allumé : couleur de la lumière]
export const VOYANTS = [
  ['powerOn', 0.18, 0.405, 'POWER|ON', 0, -0.052, '#ffdc80'],
  ['door', 0.2, 0.478, 'DOOR', 0.085, -0.036],
  ['resetOn', 0.75, 0.438, 'RESET|ON', 0.01, -0.052],
  ['transmission', 0.45, 0.497, 'TRANSMISSION', 0.03, -0.046],
  ['deadMen', 0.68, 0.513, 'DEAD MEN', -0.005, -0.044],
  ['slowRotation', 0.105, 0.568, 'SLOW|ROTATION', 0.012, -0.05],
  ['fastRotation', 0.32, 0.582, 'FAST|ROTATION', 0.015, -0.052],
  ['deadMenValve', 0.52, 0.592, 'DEAD MEN|VALVE', 0.015, -0.052],
  ['permissive', 0.735, 0.607, 'PERMISSIVE|TO OPERATE', 0.02, -0.052, '#7dff6a'],
].map(([id, u, v, nom, du, dv, lumiere]) => ({ id, u, v, nom, du, dv, lumiere, r: 6.6 }));

// éclat des voyants allumés (émissive ; au-dessus de 1, le halo du post-traitement les fait rayonner) : valeur non validée
const ECLAT = 2.6;
// coins de l'atlas des capuchons du modèle exporté (vert, bleu, faces « I » et « O ») : px d'une image de 512
const PASTILLES_CAPUCHONS = [[480, 218, 26, 22], [480, 252, 26, 22], [474, 352, 36, 36], [474, 394, 36, 36]];

// ------------------------------------------------------------------------------------------------ dessin de la face

function txt(g, s, x, y, px, c = ENCRE) {
  g.font = `bold ${px}px Arial, Helvetica, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c;
  const L = String(s).split('|');
  L.forEach((l, k) => g.fillText(l, x, y + (k - (L.length - 1) / 2) * px * 1.1));
}

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** Tache douce (dégradé radial), étirée en ellipse (sx, sy) et tournée de a. */
function tache(g, x, y, r, couleur, alpha, sx = 1, sy = 1, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(sx, sy);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, `rgba(${couleur},${alpha})`); gr.addColorStop(1, `rgba(${couleur},0)`);
  g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
}

/** Petite rayure fine, à peine courbe : claire (peinture mise à nu sous la crasse) ou foncée (rayure encrassée). */
function rayure(g, alea, x, y, l, a, alpha, ep = 0.3 + alea() * 0.3) {
  const clair = alea() < 0.68;
  g.strokeStyle = clair ? `rgba(255,253,238,${alpha})` : `rgba(64,56,38,${alpha * 0.8})`;
  g.lineWidth = ep; g.lineCap = 'round';
  const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, c = (alea() - 0.5) * l * 0.25;
  g.beginPath(); g.moveTo(x, y);
  g.quadraticCurveTo((x + ex) / 2 - Math.sin(a) * c, (y + ey) / 2 + Math.cos(a) * c, ex, ey); g.stroke();
}

/**
 * Face « CONSOLE SYSTEM » redessinée (même disposition et mêmes libellés que la visite, dessineBoitier), avec une usure
 * fine à la place des longues rayures droites. g : contexte déjà placé dans le repère de l'atlas de la visite (512 px).
 */
export function dessinerFace(g) {
  let graine = 630021;
  const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  const W = FACE.l, H = FACE.h;
  const pos = (o) => [o.u * W, o.v * H];
  g.save();
  g.beginPath(); g.rect(0, 0, W, H); g.clip();
  // peinture crème, jaunie inégalement (grandes taches très douces) et poussière fine
  g.fillStyle = CREME; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const s = alea() < 0.7;
    tache(g, alea() * W, alea() * H, 18 + alea() * 70, s ? '96,84,48' : '255,252,226', (s ? 0.025 : 0.04) + alea() * 0.035);
  }
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(70,62,42,${0.06 + alea() * 0.22})`;
    g.beginPath(); g.arc(alea() * W, alea() * H, 0.2 + alea() * 0.45, 0, 2 * PI); g.fill();
  }
  // gros filet noir à coins ronds, usé par endroits (petits éclats où la peinture crème réapparaît)
  g.strokeStyle = ENCRE; g.lineWidth = 6; rr(g, 15, 15, W - 30, H - 30, 18); g.stroke();
  for (let i = 0; i < 90; i++) {
    const t = alea(), cote = Math.floor(alea() * 4), d = 18 + t * ((cote % 2 ? H : W) - 36);
    const [x, y] = [[d, 15], [W - 15, d], [d, H - 15], [15, d]][cote];
    g.fillStyle = `rgba(214,208,160,${0.35 + alea() * 0.5})`;
    g.beginPath(); g.ellipse(x + (alea() - 0.5) * 5, y + (alea() - 0.5) * 5, 0.3 + alea() * 1.1, 0.25 + alea() * 0.6, alea() * PI, 0, 2 * PI); g.fill();
  }
  // libellés
  BOUTONS.forEach((b, k) => txt(g, b.nom, b.u * W + (k ? 0 : 4), 0.105 * H, 10.5));
  VOYANTS.forEach((q) => txt(g, q.nom, (q.u + q.du) * W, (q.v + q.dv) * H, 8.6));
  txt(g, 'CONSOLE SYSTEM', 0.47 * W, 0.757 * H, 27);
  // plaque du fabricant (marque affichée dans la visite, décision de François) et plaquette du numéro de pièce
  g.fillStyle = '#17191a'; g.fillRect(22, 428, 88, 34);
  txt(g, 'MACHINES', 66, 434, 7, '#dfe6dc'); txt(g, 'ROGER', 66, 447, 16, '#f4f4ee');
  g.fillStyle = '#c3211b'; g.fillRect(28, 456, 76, 3);
  for (let i = 0; i < 24; i++) rayure(g, alea, 24 + alea() * 84, 430 + alea() * 30, 1.5 + alea() * 4, alea() * PI, 0.12 + alea() * 0.18);
  g.fillStyle = '#ecebe2'; g.fillRect(24, 465, 86, 15);
  g.strokeStyle = ENCRE; g.lineWidth = 1; g.strokeRect(24.5, 465.5, 85, 14); txt(g, '0300045-ASS', 67, 473, 9.5);
  // autocollant bleu ovale (visite) : impression mate, pâlie, bord encrassé et un peu décollé
  g.save(); g.translate(252, 456); g.rotate(-0.08);
  g.fillStyle = '#2f5ea8'; g.beginPath(); g.ellipse(0, 0, 30, 10, 0, 0, 2 * PI); g.fill();
  g.clip();
  for (let i = 0; i < 10; i++) tache(g, (alea() - 0.5) * 50, (alea() - 0.5) * 14, 6 + alea() * 10, '220,230,245', 0.08 + alea() * 0.1);
  for (let i = 0; i < 12; i++) rayure(g, alea, (alea() - 0.5) * 50, (alea() - 0.5) * 16, 1.5 + alea() * 4, alea() * PI, 0.2 + alea() * 0.2);
  g.restore();
  g.strokeStyle = 'rgba(40,40,30,0.35)'; g.lineWidth = 0.7;
  g.beginPath(); g.ellipse(252, 456, 30, 10, -0.08, 0, 2 * PI); g.stroke();

  // crasse accumulée le long du cadre (la face est en retrait de 5,5 mm dans le cadre inox), plus forte en bas et aux coins
  [[0, 0, 0, 16, 0.2], [0, H, 0, H - 22, 0.32], [0, 0, 16, 0, 0.22], [W, 0, W - 16, 0, 0.22]].forEach(([x0, y0, x1, y1, a]) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, `rgba(58,50,32,${a})`); gr.addColorStop(1, 'rgba(58,50,32,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
  [[0, 0], [W, 0], [0, H], [W, H]].forEach(([x, y]) => tache(g, x, y, 34, '52,45,28', 0.28));
  // peinture usée sur les arêtes : petits éclats où l'acier gris apparaît
  for (let i = 0; i < 46; i++) {
    const cote = Math.floor(alea() * 4), d = alea() * (cote % 2 ? H : W), e = alea() * alea() * 5;
    const [x, y] = [[d, e], [W - e, d], [d, H - e], [e, d]][cote];
    const r = 0.5 + alea() * 1.8, n = 5 + Math.floor(alea() * 3), a0 = alea() * 2 * PI;
    g.beginPath();
    for (let k = 0; k < n; k++) { const a = a0 + (k / n) * 2 * PI, q = r * (0.5 + alea() * 0.7); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fillStyle = '#8e918b'; g.fill(); g.strokeStyle = 'rgba(70,60,40,0.45)'; g.lineWidth = 0.35; g.stroke();
  }
  for (let i = 0; i < 9; i++) { // points de rouille, près des bords
    const x = alea() < 0.5 ? 6 + alea() * 22 : W - 6 - alea() * 22, y = 20 + alea() * (H - 40);
    g.fillStyle = `rgba(140,82,28,${0.25 + alea() * 0.3})`; g.beginPath(); g.arc(x, y, 0.4 + alea() * 1.1, 0, 2 * PI); g.fill();
  }

  // autour des boutons : ombre de contact, traces de doigts (surtout dessous : la main arrive par le bas), rayures en
  // arc (bagues, clés, ongles)
  for (const b of BOUTONS) {
    const [x, y] = pos(b), R = b.r * 2; // mm → px (0,5 mm par px)
    tache(g, x + R * 0.12, y + R * 0.6, R * 1.9, '74,60,34', 0.2, 1, 0.72);
    for (let i = 0; i < 14; i++) {
      const a = PI * (0.1 + alea() * 0.8) + (alea() < 0.25 ? PI : 0), q = R * (1.05 + alea() * 0.6);
      tache(g, x + Math.cos(a) * q, y + Math.sin(a) * q, 3 + alea() * 3.5, '60,50,30', 0.05 + alea() * 0.07, 1, 0.65, a + PI / 2);
    }
    for (let i = 0; i < 34; i++) {
      const a = alea() * 2 * PI, q = R * (1.04 + alea() * 0.4), l = 0.06 + alea() * 0.22, cl = alea() < 0.7;
      g.strokeStyle = cl ? `rgba(255,253,238,${0.1 + alea() * 0.18})` : `rgba(64,56,38,${0.08 + alea() * 0.12})`;
      g.lineWidth = 0.25 + alea() * 0.3; g.beginPath(); g.arc(x, y, q, a, a + l); g.stroke();
    }
    const gr = g.createRadialGradient(x, y, R * 0.9, x, y, R * 1.32);
    gr.addColorStop(0, 'rgba(30,26,16,0.5)'); gr.addColorStop(1, 'rgba(30,26,16,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R * 1.32, 0, 2 * PI); g.fill();
  }
  for (const q of VOYANTS) {
    const [x, y] = pos(q), R = q.r * 2;
    tache(g, x + 1, y + R * 0.5, R * 1.7, '74,60,34', 0.1, 1, 0.7);
    for (let i = 0; i < 6; i++) { const a = alea() * 2 * PI; rayure(g, alea, x + Math.cos(a) * R * 1.3, y + Math.sin(a) * R * 1.3, 1.5 + alea() * 3, a + PI / 2, 0.1 + alea() * 0.15); }
    const gr = g.createRadialGradient(x, y, R * 0.85, x, y, R * 1.4);
    gr.addColorStop(0, 'rgba(30,26,16,0.45)'); gr.addColorStop(1, 'rgba(30,26,16,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R * 1.4, 0, 2 * PI); g.fill();
  }
  // petites rayures fines partout (0,5 à 4 mm), plus nombreuses dans le haut, à portée de main ; quelques griffures
  // groupées (outil frotté sur la face)
  for (let i = 0; i < 700; i++) {
    const y = H * Math.pow(alea(), 1.25);
    rayure(g, alea, alea() * W, y, 1 + alea() * alea() * 9, alea() * 2 * PI, 0.1 + alea() * 0.24);
  }
  for (let k = 0; k < 7; k++) {
    const x = 30 + alea() * (W - 60), y = 40 + alea() * (H - 120), a = alea() * PI;
    for (let i = 0; i < 9; i++) rayure(g, alea, x + (alea() - 0.5) * 10, y + (alea() - 0.5) * 10, 2 + alea() * 5, a + (alea() - 0.5) * 0.2, 0.1 + alea() * 0.14, 0.25);
  }
  g.restore();
}

// ------------------------------------------------------------------------------------------------ pièces tournées

/** Retire d'un maillage indexé les triangles dont le centre (monde) répond à « dedans ». */
export function retirerTriangles(mesh, dedans, filtre = () => true) {
  const g = mesh.geometry, P = g.attributes.position, I = g.index;
  if (!I) return;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), garde = [];
  for (let k = 0; k < I.count; k += 3) {
    a.fromBufferAttribute(P, I.getX(k)).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(P, I.getX(k + 1)).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(P, I.getX(k + 2)).applyMatrix4(mesh.matrixWorld);
    if (!(filtre(I.getX(k)) && dedans(a.add(b).add(c).multiplyScalar(1 / 3)))) garde.push(I.getX(k), I.getX(k + 1), I.getX(k + 2));
  }
  if (garde.length < I.count) g.setIndex(garde);
}


/** Pièce tournée d'axe +Z (profil [rayon, hauteur] en mm, rendu en m). */
function tour(profil, seg) {
  const g = new THREE.LatheGeometry(profil.map(([r, z]) => new THREE.Vector2(r / 1000, z / 1000)), seg);
  g.rotateX(PI / 2);
  return g;
}

/** Couleur constante en attribut (fusion des pièces de plastique de couleurs différentes en un seul maillage). */
function teinter(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

function canevas(w, h, dessin) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Profils (mm). Arrêt d'urgence : collerette noire Ø 35 mm, 12 mm de haut, puis champignon Ø 41 mm (visite).
const P_COLLERETTE = [[17.6, 0], [17.6, 0.8], [17.2, 1.6], [16.6, 2.4], [16.4, 9.6], [16.1, 10.9], [15.4, 11.7], [14.2, 12.0], [11.2, 12.0], [11.0, 11.6]];
const P_CHAMPIGNON = [[9.6, 11.5], [9.8, 15.6], [12.5, 16.2], [16.5, 16.9], [19.2, 17.8], [20.3, 19.2], [20.5, 21.6], [20.3, 23.6], [19.6, 25.2], [18.2, 26.6],
  [15.6, 27.8], [11.8, 28.7], [7.4, 29.2], [3.2, 29.45], [0, 29.5]];
// Boutons-poussoirs : bague chromée Ø 30,4 mm (5,5 mm de haut) et capuchon de couleur en léger retrait (visite).
const P_BAGUE = [[15.2, 0], [15.2, 0.9], [15.0, 2.0], [14.6, 3.4], [14.0, 4.6], [13.2, 5.35], [12.5, 5.5], [12.0, 5.1], [11.9, 3.6]];
const P_CAPUCHON = [[11.6, 1.5], [11.6, 3.4], [11.45, 3.95], [11.1, 4.25], [10.7, 4.35]];
const Z_CAPUCHON = 4.35;
// Voyants : bague chromée Ø 13,2 mm et lentille bombée Ø 9 mm qui dépasse de 3 mm.
const P_BAGUE_V = [[6.6, 0], [6.6, 0.5], [6.45, 1.2], [6.05, 1.9], [5.45, 2.3], [4.85, 2.35], [4.55, 2.1]];
const P_LENTILLE = [[4.6, 1.9], [4.55, 2.6], [4.25, 3.4], [3.7, 4.1], [2.9, 4.6], [1.9, 4.9], [0.9, 5.05], [0, 5.1]];

/** Faces des trois capuchons (START « I », STOP « O », RESET uni) : trois cases de 128 px. */
function texFaces() {
  return canevas(384, 128, (g) => {
    let graine = 77017;
    const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
    BOUTONS.slice(1).forEach((b, k) => {
      const x = 64 + k * 128, y = 64;
      g.fillStyle = b.couleur; g.fillRect(k * 128, 0, 128, 128);
      // centre un peu poli par les doigts, bord encrassé
      tache(g, x, y, 46, '255,255,255', 0.1);
      const gr = g.createRadialGradient(x, y, 44, x, y, 64);
      gr.addColorStop(0, 'rgba(20,16,10,0)'); gr.addColorStop(1, 'rgba(20,16,10,0.55)');
      g.fillStyle = gr; g.fillRect(k * 128, 0, 128, 128);
      g.fillStyle = g.strokeStyle = '#f1efe4';
      if (b.signe === 'I') { rr(g, x - 6, y - 29, 12, 58, 2.5); g.fill(); }
      if (b.signe === 'O') { g.lineWidth = 9; g.beginPath(); g.arc(x, y, 24, 0, 2 * PI); g.stroke(); }
      for (let i = 0; i < 30; i++) rayure(g, alea, k * 128 + 20 + alea() * 88, 20 + alea() * 88, 2 + alea() * 6, alea() * 2 * PI, 0.06 + alea() * 0.12, 0.6);
    });
  });
}

/** Lentille vue de profil : de son bord (v = 0, bas du canevas) à son centre (v = 1, haut) ; anneaux de Fresnel
 *  (contraste a). */
function texLentille(fond, centre, a = 0.13) {
  return canevas(4, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, fond); gr.addColorStop(1, centre);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 8 + k * 9, w, 3); }
  });
}

/** Halo de la lumière d'un voyant sur la face (fondu additif) : blanc au centre, noir au bord. */
let HALO = null;
function texHalo() {
  if (!HALO) HALO = canevas(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.28, '#7a7a7a'); gr.addColorStop(0.6, '#1c1c1c'); gr.addColorStop(1, '#000000');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  return HALO;
}

/**
 * Remplace les boutons et voyants à facettes du boîtier par des pièces tournées.
 * repere : point et axes de la face au centre (pointUV de console-stm.js : p, Pu, Pv, n ; monde) ;
 * mailles : { boitier, noir, rouge, chrome, jaune, lampe } du décor.
 * Rend { objet, voyant(id, allume) } ou null.
 */
export function commandesConsole({ repere, mailles }) {
  const { boitier, noir, rouge, chrome, jaune, lampe } = mailles;
  if (!repere?.n) return null;
  // repère de la face : X vers la droite (u), Z sortant (normale de la face), Y vers le haut ; s = m par px de l'atlas
  const s = repere.Pu.length() / 512;
  const Z = repere.n.clone().normalize();
  const X = repere.Pu.clone().addScaledVector(Z, -repere.Pu.dot(Z)).normalize();
  const Y = new THREE.Vector3().crossVectors(Z, X);
  const O = repere.p;
  const ici = (q) => [(q.u * FACE.l - FACE.l / 2) * s, (FACE.h / 2 - q.v * FACE.h) * s]; // centre d'une commande (m, repère de la face)
  const monde = (q) => { const [x, y] = ici(q); return O.clone().addScaledVector(X, x).addScaledVector(Y, y); };

  // ---- retrait des pièces à facettes : triangles devant la face, dans le rayon d'une commande
  const centres = [...BOUTONS, ...VOYANTS].map((q) => ({ c: monde(q), r: (q.r + 2.5) / 1000 }));
  const _d = new THREE.Vector3();
  const devant = (c) => centres.some((q) => {
    _d.subVectors(c, q.c);
    const h = _d.dot(Z), rad = Math.sqrt(Math.max(0, _d.lengthSq() - h * h));
    return h > -0.002 && h < 0.04 && rad < q.r;
  });
  for (const m of [noir, rouge, chrome]) if (m) retirerTriangles(m, devant);
  const UV = boitier.geometry.attributes.uv;
  retirerTriangles(boitier, devant, (i) => {
    const x = UV.getX(i) * 512, y = (1 - UV.getY(i)) * 512;
    return PASTILLES_CAPUCHONS.some(([a, b, w, h]) => x > a - 5 && x < a + w + 5 && y > b - 5 && y < b + h + 5);
  });
  for (const m of [jaune, lampe]) if (m) m.visible = false; // lentilles allumées du modèle exporté (POWER ON, PERMISSIVE)

  // ---- pièces neuves, dans le repère de la face
  const objet = new THREE.Group();
  objet.name = 'console-commandes';
  objet.matrixAutoUpdate = false;
  objet.matrix.makeBasis(X, Y, Z).setPosition(O);
  const ombre = !!noir?.castShadow;
  const ajouter = (geos, mat, nom) => {
    const g = geos.length > 1 ? mergeGeometries(geos) : geos[0];
    const m = new THREE.Mesh(g, mat);
    m.name = nom; m.castShadow = ombre; m.receiveShadow = true;
    objet.add(m);
    return m;
  };
  const place = (g, q, z = 0) => { const [x, y] = ici(q); return g.translate(x, y, z / 1000); };

  const plastiques = [], chromes = [], faces = [];
  const [E, ...poussoirs] = BOUTONS;
  plastiques.push(place(teinter(tour(P_CHAMPIGNON, 56), '#b8121a'), E));
  poussoirs.forEach((b, k) => {
    chromes.push(place(tour(P_BAGUE, 48), b));
    plastiques.push(place(teinter(tour(P_CAPUCHON, 40), b.couleur), b));
    const f = new THREE.CircleGeometry(10.7 / 1000, 40), U = f.attributes.uv;
    for (let i = 0; i < U.count; i++) U.setX(i, (k + U.getX(i)) / 3);
    faces.push(place(f, b, Z_CAPUCHON));
  });
  for (const q of VOYANTS) chromes.push(place(tour(P_BAGUE_V, 32), q));

  const matPlastique = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0 });
  matPlastique.name = 'console-plastique';
  const matCollerette = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.62, metalness: 0 });
  matCollerette.name = 'console-collerette';
  const matFaces = new THREE.MeshStandardMaterial({ map: texFaces(), roughness: 0.34, metalness: 0 });
  matFaces.name = 'console-faces-boutons';
  const matChrome = chrome?.material || new THREE.MeshStandardMaterial({ color: 0xaeada6, metalness: 0.75, roughness: 0.45 });
  ajouter(plastiques, matPlastique, 'console-champignon-capuchons');
  ajouter([place(tour(P_COLLERETTE, 48), E)], matCollerette, 'console-collerette');
  ajouter(faces, matFaces, 'console-faces-boutons');
  ajouter(chromes, matChrome, 'console-bagues');

  // ---- voyants : lentilles éteintes (verre fumé sombre) fondues ensemble ; chaque voyant allumé a la sienne
  const eteintes = VOYANTS.filter((q) => !q.lumiere).map((q) => place(tour(P_LENTILLE, 28), q));
  const matEteinte = new THREE.MeshStandardMaterial({ color: 0x2a2c2e, map: texLentille('#6a6c6e', '#9a9c9e'), roughness: 0.12, metalness: 0 });
  matEteinte.name = 'console-lentille-eteinte';
  ajouter(eteintes, matEteinte, 'console-lentilles');
  const voyants = {};
  for (const q of VOYANTS.filter((v) => v.lumiere)) {
    const c = new THREE.Color(q.lumiere);
    const mat = new THREE.MeshStandardMaterial({
      color: c, map: texLentille('#b0b0b0', '#ffffff', 0.05), emissive: c, emissiveMap: texLentille('#8a8a8a', '#ffffff', 0.04),
      emissiveIntensity: ECLAT, roughness: 0.15, metalness: 0,
    });
    mat.name = `console-voyant-${q.id}`;
    const m = ajouter([place(tour(P_LENTILLE, 28), q)], mat, `console-voyant-${q.id}`);
    m.castShadow = false;
    // lueur sur la face autour de la bague (fondu additif, pas d'ombre ni de profondeur écrite)
    const mh = new THREE.MeshBasicMaterial({ map: texHalo(), color: c.clone().multiplyScalar(0.9), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
    mh.name = `console-halo-${q.id}`;
    const h = new THREE.Mesh(place(new THREE.CircleGeometry(0.02, 32), q, 0.35), mh);
    h.name = `console-halo-${q.id}`; h.renderOrder = 1;
    objet.add(h);
    voyants[q.id] = { mat, halo: h, couleur: c };
  }
  const eteint = new THREE.Color(0x2a2c2e);
  return {
    objet,
    /** Allume ou éteint un voyant qui a sa lumière (powerOn, permissive). */
    voyant(id, allume) {
      const v = voyants[id];
      if (!v) return;
      v.mat.emissiveIntensity = allume ? ECLAT : 0;
      v.mat.color.copy(allume ? v.couleur : eteint);
      v.halo.visible = !!allume;
    },
  };
}

// ------------------------------------------------------------------------------------------------ DR1500-U

// Télécommande à leviers de la console de la DR1500-U (décor de la visite, equipement-dr.glb ; modèle du catalogue :
// src/models/dr1500-u/parts/P026.js, pièces 20 à 23, d'après la photo du client). Même défaut que la console de la
// STM-1500 : à l'export, le coup-de-poing d'arrêt d'urgence et son embase jaune, le bouton vert, le bouton rond noir
// et les boutons des cinq interrupteurs à manette ont été réduits à quelques facettes. Ils sont refaits en pièces
// tournées aux profils du catalogue, ajustés au diamètre et à la hauteur relevés sur les pièces exportées (même place,
// mêmes matières du décor).
// Places du catalogue relatives au bouton vert (mm, dans le plan du pont : u vers la droite de l'opérateur, w vers
// l'arrière de la télécommande) ; rayon de recherche des triangles exportés.
const TELECOMMANDE = {
  estop: { u: 32, w: 10, r: 27 },
  noir: { u: 74, w: -2, r: 21 },
  manettes: [[-62, 28], [-34, -4], [108, -2], [140, 6], [174, 13]].map(([u, w]) => ({ u, w, r: 11 })),
};
// Profils (mm, base à 0) : catalogue P026, arêtes adoucies
const P_EMBASE = [[24.2, 0], [24.2, 3.0], [23.8, 3.9], [22.6, 5.2], [21.0, 5.9], [18.8, 6.1], [18.2, 6.6], [18.0, 8.0], [18.0, 15.2], [17.4, 16.0], [12.5, 16.0]];
const P_COUP_DE_POING = [[11.6, 14.0], [11.8, 21.8], [14.5, 22.5], [18.0, 23.1], [19.6, 23.9], [20.3, 25.2], [20.4, 27.0], [20.0, 28.6], [18.8, 30.4],
  [16.5, 32.2], [12.5, 33.8], [7.5, 34.7], [3.2, 35.0], [0, 35.1]];
const P_VERT = [[11.2, 0], [11.2, 3.4], [10.8, 4.2], [9.6, 4.8], [8.3, 5.0], [8.0, 5.6], [8.0, 10.6], [7.7, 12.0], [7.0, 12.7], [5.5, 13.0], [0, 13.1]];
const P_NOIR = [[16.2, 0], [16.2, 2.4], [15.9, 3.4], [14.8, 5.6], [13.0, 7.8], [10.4, 9.9], [7.0, 11.6], [3.5, 12.3], [0, 12.5]];
const P_MANETTE = [[7.5, 0], [7.5, 13.5], [7.3, 15.2], [6.6, 16.8], [5.2, 18.2], [3.0, 18.9], [0, 19.0]];

/** Triangles d'un maillage (indices et sommets dans le monde). */
function triangles(mesh) {
  const P = mesh.geometry.attributes.position, I = mesh.geometry.index;
  const n = I ? I.count : P.count, id = (k) => (I ? I.getX(k) : k), out = [];
  for (let k = 0; k < n; k += 3) {
    const v = [id(k), id(k + 1), id(k + 2)].map((i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld));
    out.push({ v, m: v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1 / 3) });
  }
  return out;
}

/** Remplace les commandes à facettes de la télécommande de la DR1500-U. groupe : décor placé (repère du monde).
 *  Rend un objet (repère du monde) à ajouter à la scène, ou null. */
export function telecommandeDR(groupe) {
  groupe.updateMatrixWorld(true);
  // région de la télécommande (repère de la simulation)
  const zone = new THREE.Box3(new THREE.Vector3(-4.4, 0.8, 1.3), new THREE.Vector3(-3.9, 1.2, 1.9));
  const parMat = {};
  groupe.traverse((o) => {
    if (!o.isMesh || !/^(green|red|safety|rubber|plastic)$/.test(o.material?.name || '')) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!zone.intersectsBox(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))) return;
    (parMat[o.material.name] ||= []).push(o);
  });
  const vert = (parMat.green || []).find((o) => {
    const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), d = b.getSize(new THREE.Vector3());
    return Math.max(d.x, d.y, d.z) < 0.04;
  });
  if (!vert) return null;
  // axe du pont : normale du dessus du bouton vert ; repère du plan : e1 (≈ +Z du monde, droite de l'opérateur), e2
  const tv = triangles(vert), axe = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3();
  for (const t of tv) {
    _n.subVectors(t.v[1], t.v[0]).cross(_a.subVectors(t.v[2], t.v[0]));
    if (Math.abs(_n.y) > 0.3 * _n.length()) axe.addScaledVector(_n, Math.sign(_n.y));
  }
  if (axe.lengthSq() < 1e-12) return null;
  axe.normalize();
  const e1 = new THREE.Vector3(0, 0, 1).addScaledVector(axe, -axe.z).normalize(), e2 = new THREE.Vector3().crossVectors(axe, e1);
  const O = new THREE.Box3().setFromPoints(tv.flatMap((t) => t.v)).getCenter(new THREE.Vector3());
  const plan = (p) => { _a.subVectors(p, O); return [_a.dot(e1) * 1000, _a.dot(e2) * 1000, _a.dot(axe) * 1000]; }; // mm
  // groupe de triangles exportés : centre dans le plan, rayon, bas et haut (mm)
  const mesure = (ts) => {
    let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9, h0 = 1e9, h1 = -1e9;
    for (const t of ts) for (const p of t.v) {
      const [u, w, h] = plan(p);
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w); h0 = Math.min(h0, h); h1 = Math.max(h1, h);
    }
    return { u: (u0 + u1) / 2, w: (w0 + w1) / 2, r: Math.max(u1 - u0, w1 - w0) / 2, h0, h1 };
  };
  const pres = (q, hMin = -40) => (t) => { const [u, w, h] = plan(t.m); return Math.hypot(u - q.u, w - q.w) < q.r && h > hMin && h < 60; };
  const objet = new THREE.Group();
  objet.name = 'telecommande-commandes';
  const poser = (profil, mat, m, rNom, hNom) => {
    const g = tour(profil, 48);
    g.scale(m.r / rNom, m.r / rNom, (m.h1 - m.h0) / hNom);
    const o = new THREE.Mesh(g, mat);
    o.matrixAutoUpdate = false;
    o.matrix.makeBasis(e1, e2, axe).setPosition(O.clone().addScaledVector(e1, m.u / 1000).addScaledVector(e2, m.w / 1000).addScaledVector(axe, m.h0 / 1000));
    o.castShadow = vert.castShadow; o.receiveShadow = true;
    objet.add(o);
    return o;
  };
  // une matière par nom : les triangles d'une commande peuvent être dans un seul des maillages de cette matière
  const prendre = (nom, test) => {
    const ts = [];
    for (const o of parMat[nom] || []) { const t = triangles(o).filter(test); if (t.length) { ts.push(...t); retirerTriangles(o, (c) => test({ m: c })); } }
    return ts.length ? { ts, mat: parMat[nom][0].material } : null;
  };
  // bouton vert : maillage entier
  const mv = mesure(tv);
  vert.visible = false;
  poser(P_VERT, vert.material, mv, 11.2, 13.1);
  // coup-de-poing rouge sur embase jaune : hauteur totale relevée de l'embase au dessus du champignon
  const E = TELECOMMANDE.estop, rouge = prendre('red', pres(E)), jaune = prendre('safety', pres(E));
  if (rouge && jaune) {
    const mj = mesure(jaune.ts), mr = mesure(rouge.ts), m = { u: mr.u, w: mr.w, r: mr.r, h0: mj.h0, h1: mr.h1 };
    poser(P_EMBASE, jaune.mat, { ...m, r: mj.r }, 24.2, 35.1);
    poser(P_COUP_DE_POING, rouge.mat, m, 20.4, 35.1);
  }
  // bouton rond noir
  const N = prendre('rubber', pres(TELECOMMANDE.noir));
  if (N) poser(P_NOIR, N.mat, mesure(N.ts), 16.2, 12.5);
  // boutons des interrupteurs à manette (au-dessus du pont, dans le plastique noir de la coque)
  for (const q of TELECOMMANDE.manettes) {
    const M = prendre('plastic', pres(q, -6));
    if (M) poser(P_MANETTE, M.mat, mesure(M.ts), 7.5, 19.0);
  }
  return objet;
}
