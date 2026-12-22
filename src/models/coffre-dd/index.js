// Coffre à outils ITH (Machines Roger International) : modèle 3D d'après le
// dessin 087 « Coffre à outil ITH » (M.R.I. Inc., D. Côté, juin 2011) : plan de
// coupes des tôles, trois vues cotées et détails 1 à 3. L'épaisseur des tôles
// et les pentures ne sont pas détaillées sur le dessin (estimées). La peinture
// (rouge dehors, blanc dedans) et les ajouts du coffre ouvert (tiroir, panier,
// crochets, autocollant) viennent des photos ; le contenu n'est pas modélisé.
// Sur le dessus, à gauche : support de tube D-D du dessin 0102803 (P03) ; sa
// position et son orientation sur le coffre ne figurent sur aucun dessin.
// Sur le côté gauche : boîte à clés du dessin Foresco C16062863 (P04), placée
// d'après une photo du coffre (vers le bas du côté, à mi-profondeur), non cotée.
// Repère : X largeur, Y vers le haut, +Z côté portes.

import { MeshStandardMaterial, Texture, RepeatWrapping, SRGBColorSpace } from 'three';
import { mat, withFinish } from '../../viewer/materials.js';
import epiroc from '../epiroc-ith/index.js';
import { reuse } from '../reuse.js';
import { masse, marteau, crochet } from './outils.js';

// Contenu du coffre (liste de matériel du coffre 629, calibre N) : outils du
// catalogue Epiroc repris tels quels — carottier NU Excore (P076), tête (P077),
// overshot Excore II (P080) et leurs sous-assemblages.
const EPIROC = reuse(epiroc, { E076: 'P076', E077: 'P077', E080: 'P080', E098: 'P098', E100: 'P100', E096: 'P096' });

const IN = 0.0254;
const W = 48 * IN, D = 39.5 * IN; // largeur, profondeur (vue de côté)
const Y0 = 4 * IN; // dessous de la caisse, posée sur les tubes 4 × 4 × 1/4
const H = Y0 + 54 * IN; // dessus de la caisse (derrière de 54 po)
const YK = Y0 + 21 * IN; // haut du devant, bas des portes
const ZT = -D / 2 + 20 * IN; // arête avant du dessus (20 po)
const T = 0.125 * IN; // tôle : épaisseur non indiquée sur le dessin
const RUN = D / 2 - ZT, RISE = H - YK;
const TILT = Math.atan2(RUN, RISE); // inclinaison des portes par rapport à la verticale
const L = Math.hypot(RUN, RISE); // hauteur des portes le long de la pente (38 5/8 po sur le dessin)
const WI = W - 2 * T - 0.006; // largeur intérieure
const ZB = -D / 2 + T; // face intérieure du derrière
const SH_D = 16 * IN, LIP = 4 * IN, DIV_H = 12 * IN; // tablettes : fond, devant, divisions
const YA = H - DIV_H, YB = H - 2 * DIV_H; // dessus des tablettes du haut et du bas
const KEY_BOX = [-W / 2, Y0 + 20 * IN, 2 * IN]; // haut de la boîte à clés, sur le côté gauche (d'après la photo)
const HOOK = [-W / 2, Y0 + 44 * IN, -D / 2 + 9 * IN]; // crochet du côté gauche (position supposée)
const ROD = 0.375 * IN; // rayon de la tige de 3/4 po

// Rouge du coffre (photo) : laque ternie, un peu passée, sur une tôle mince qui ondule. Même nom que la matière commune :
// l'export pour moteur de jeu classe les matières par nom.
const ROUGE = mat('red').clone();
ROUGE.name = 'red';
ROUGE.color.set(0xa3231f);
ROUGE.roughness = 0.52;
ROUGE.clearcoat = 0.45;
ROUGE.clearcoatRoughness = 0.34;
withFinish(ROUGE, 'paint', { fine: 0.03, wave: 0.035, cs: 1.15, rough: 0.35, tint: 0.16, env: 1.2 });

// Saleté des grandes tôles debout (navigateur seulement) : rouge brossé, un peu inégal, film de poussière de roc et
// éclaboussures de boue de plus en plus serrées vers le bas, quelques coulures. Le bas de l'image est au sol.
const TUILE_X = 1.4, TUILE_Y = 1.5;
let ROUGE_SALI = null;
function rougeSali() {
  if (ROUGE_SALI || typeof document === 'undefined') return ROUGE_SALI || ROUGE;
  const w = 2048, h = 1536, toiles = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
  const [x, q] = toiles.map((c) => c.getContext('2d'));
  let a = 4243;
  const r = () => (a = (a * 16807) % 2147483647) / 2147483647, Y = (m) => h * (1 - m / TUILE_Y);
  x.fillStyle = '#a3231f'; x.fillRect(0, 0, w, h);
  q.fillStyle = '#808080'; q.fillRect(0, 0, w, h);
  /** Tache douce, répétée de l'autre côté de l'image pour que la tuile se raccorde. */
  const tache = (cx, cy, rx, ry, t, al, rug = 0) => {
    for (const d of cx < rx ? [0, w] : cx > w - rx ? [0, -w] : [0]) for (const [c, k, l] of rug ? [[x, t, al], [q, '232,232,232', al * rug]] : [[x, t, al]]) {
      c.save(); c.translate(cx + d, cy); c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${k},${l})`); g.addColorStop(0.6, `rgba(${k},${l * 0.6})`); g.addColorStop(1, `rgba(${k},0)`);
      c.fillStyle = g; c.fillRect(-rx, -rx, 2 * rx, 2 * rx); c.restore();
    }
  };
  for (let i = 0; i < 90; i++) tache(r() * w, r() * h, 90 + 260 * r(), 60 + 160 * r(), r() < 0.5 ? '188,66,58' : '112,18,15', 0.05 + 0.09 * r());
  // Film de poussière : dense au pied, éteint à un demi-mètre.
  for (const [c, k, al] of [[x, '134,127,116', 0.5], [q, '225,225,225', 0.6]]) {
    const g = c.createLinearGradient(0, Y(0.62), 0, Y(0.1));
    g.addColorStop(0, `rgba(${k},0)`); g.addColorStop(0.55, `rgba(${k},${al * 0.16})`); g.addColorStop(0.85, `rgba(${k},${al * 0.5})`); g.addColorStop(1, `rgba(${k},${al})`);
    c.fillStyle = g; c.fillRect(0, Y(0.62), w, h);
  }
  for (let i = 0; i < 110; i++) { const cx = r() * w, y0 = Y(0.25 + 1.2 * r()), l = h * (0.03 + 0.2 * r() ** 2), g = x.createLinearGradient(0, y0, 0, y0 + l); g.addColorStop(0, `rgba(168,150,138,${0.05 + 0.14 * r()})`); g.addColorStop(1, 'rgba(168,150,138,0)'); x.fillStyle = g; x.fillRect(cx, y0, 1.5 + 5 * r(), l); }
  const BOUES = ['124,117,105', '106,99,88', '142,135,122'];
  // Tubes de base, au ras du sol : presque tout le rouge est sous la boue séchée.
  for (const [c, k, al] of [[x, '112,103,91', 0.5], [q, '232,232,232', 0.7]]) {
    const g = c.createLinearGradient(0, Y(0.105), 0, Y(0.02));
    g.addColorStop(0, `rgba(${k},0)`); g.addColorStop(0.35, `rgba(${k},${al * 0.6})`); g.addColorStop(1, `rgba(${k},${al})`);
    c.fillStyle = g; c.fillRect(0, Y(0.105), w, h);
  }
  for (let i = 0; i < 260; i++) tache(r() * w, Y(0.09 * r()), 12 + 50 * r(), 6 + 20 * r(), BOUES[i % 3], 0.25 + 0.45 * r(), 1);
  for (let i = 0; i < 420; i++) tache(r() * w, Y(0.1 + 0.075 * r() ** 1.6), 10 + 46 * r(), 6 + 22 * r(), BOUES[i % 3], 0.2 + 0.4 * r(), 1);
  for (let i = 0; i < 6500; i++) {
    const y = 0.1 - 0.13 * Math.log(1 - 0.985 * r()), cx = r() * w, d = 0.7 + 4.2 * r() ** 4 * (y < 0.35 ? 1 : 0.6), al = (0.25 + 0.55 * r()) * Math.min(1, 0.35 / y);
    for (const [c, k] of [[x, BOUES[i % 3]], [q, '232,232,232']]) { c.fillStyle = `rgba(${k},${al})`; c.beginPath(); c.ellipse(cx, Y(y), d, d * (0.7 + 0.9 * r()), 0, 0, 7); c.fill(); }
  }
  for (let i = 0; i < 70; i++) { const cx = r() * w, cy = Y(0.2 + 1.2 * r()), l = 10 + 90 * r() ** 2, t = (r() - 0.5) * 1.6; x.strokeStyle = `rgba(206,120,108,${0.12 + 0.25 * r()})`; x.lineWidth = 0.7 + r(); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + l * Math.cos(t), cy + l * Math.sin(t)); x.stroke(); }
  const [map, rugueux] = toiles.map((c) => { const t = new Texture(c); t.wrapS = RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; });
  map.colorSpace = SRGBColorSpace;
  ROUGE_SALI = ROUGE.clone();
  Object.assign(ROUGE_SALI, { name: 'red', map, roughnessMap: rugueux, roughness: 1, clearcoat: 0.18 });
  ROUGE_SALI.color.set(0xffffff);
  return withFinish(ROUGE_SALI, 'paint', { fine: 0.03, wave: 0.035, cs: 1.15, rough: 0.2, tint: 0.1, env: 1.2 });
}
/** Pose l'image de saleté sur les tôles rouges de l'objet, d'après leur place dans le coffre. */
function crotter(obj, THREE) {
  if (typeof document === 'undefined') return obj;
  obj.updateMatrixWorld(true);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  obj.traverse((o) => {
    if (!o.isMesh || o.material !== ROUGE) return;
    const g = (o.geometry = o.geometry.clone()), P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2);
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(N, i).applyMatrix3(nm);
      const devant = Math.abs(n.z) >= Math.abs(n.x);
      uv[2 * i] = (devant ? p.x : p.z) / TUILE_X + (devant ? (n.z > 0 ? 0 : 0.37) : n.x > 0 ? 0.19 : 0.71);
      uv[2 * i + 1] = p.y / TUILE_Y;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    o.material = rougeSali();
  });
  return obj;
}

/** Tôle à deux couches : rouge du côté de la normale (axe 0-2, signe), blanc de l'autre. */
function panel(S, size, pos, axis, sign) {
  const out = [...size], inn = [...size], po = [...pos], pi = [...pos];
  out[axis] = inn[axis] = T / 2;
  for (let k = 0; k < 3; k++) if (k !== axis) inn[k] -= 2 * T;
  po[axis] += (sign * T) / 4;
  pi[axis] -= (sign * T) / 4;
  return S.group(S.box(...out, ROUGE, { pos: po }), S.box(...inn, 'white', { pos: pi }));
}

/** Tôle découpée dans le plan ZY (profil [z, y]), épaisseur selon X. */
function cheek(S, pts, t, material, x, holes = []) {
  const m = S.extrude(pts, t, material, { holes });
  m.rotation.y = -Math.PI / 2;
  m.position.x = x;
  return m;
}

/** Côté : tôle de 40 × 54 po, coupée à 21 po au devant et à 20 po au dessus. */
function side(S, s) {
  const prof = [[-D / 2, Y0], [D / 2, Y0], [D / 2, YK], [ZT, H], [-D / 2, H]];
  const e = T;
  const profIn = [[-D / 2 + e, Y0 + e], [D / 2 - e, Y0 + e], [D / 2 - e, YK], [ZT, H - e], [-D / 2 + e, H - e]];
  return S.group(cheek(S, prof, T / 2, ROUGE, s * (W / 2 - T / 4)), cheek(S, profIn, T / 2, 'white', s * (W / 2 - (3 * T) / 4)));
}

/**
 * Arêtes de la caisse soudées par l'extérieur : joint rempli, meulé et arrondi (photo du coffre), entre le côté et le
 * devant, le derrière, le dessus.
 */
function joints(S, s) {
  const e = 0.0014, r = 0.0028, x = s * (W / 2 - e);
  const zd = D / 2 - e, za = -D / 2 + e, yh = H - e;
  return [
    S.rod([x, Y0 + 0.003, zd], [x, YK - 0.004, zd], r, ROUGE, 8),
    S.rod([x, Y0 + 0.003, za], [x, yh, za], r, ROUGE, 8),
    S.rod([x, yh, za], [x, yh, ZT - 0.004], r, ROUGE, 8),
  ];
}

/**
 * Tube de base 4 × 4 × 1/4 po, d'avant en arrière, soudé sous le fond. Bouts
 * ouverts pour y glisser les fourches (le dessin 087 demande de les fermer).
 */
function baseTube(S) {
  const a = Y0, t = 0.25 * IN, o = (a - t) / 2;
  const tube = S.merged([
    S.box(a, t, D, ROUGE, { pos: [0, t / 2, 0] }), S.box(a, t, D, ROUGE, { pos: [0, a - t / 2, 0] }),
    S.box(t, a - 2 * t, D, ROUGE, { pos: [o, a / 2, 0] }), S.box(t, a - 2 * t, D, ROUGE, { pos: [-o, a / 2, 0] }),
  ], ROUGE);
  // Cordons de soudure le long des deux arêtes du haut, contre le fond de la caisse.
  const z = D / 2 - 0.02;
  return S.group(tube, ...[-1, 1].map((s) => S.weld([[s * (a / 2 + 0.002), a - 0.003, -z], [s * (a / 2 + 0.002), a - 0.003, z]], 0.006, ROUGE)));
}

/** Oreille de levage (détail 1) : plaque de 6 × 4 po, rond de 3 1/2 po, trou de 2 1/2 po. */
function liftLug(S) {
  const r = 1.75 * IN, cy = 4 * IN - r, bx = 3 * IN;
  const d = Math.hypot(bx, cy), a0 = Math.atan2(-cy, bx) + Math.acos(r / d);
  const pts = [[-bx, 0], [bx, 0]];
  for (let i = 0; i <= 16; i++) { const a = a0 + (i / 16) * (Math.PI - 2 * a0); pts.push([r * Math.cos(a), cy + r * Math.sin(a)]); }
  return cheek(S, pts, 0.375 * IN, ROUGE, 0, [[0, cy, 1.25 * IN]]);
}

/** Tige pliée en U : pattes en a = 0 et a = len, hauteur h, coins arrondis ; map place le point (a, b) du profil. */
function uRod(S, len, h, map, material = ROUGE) {
  const rc = 1 * IN, pts = [[0, 0]];
  for (let i = 0; i <= 6; i++) { const a = Math.PI - (i / 6) * (Math.PI / 2); pts.push([rc + rc * Math.cos(a), h - rc + rc * Math.sin(a)]); }
  for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 - (i / 6) * (Math.PI / 2); pts.push([len - rc + rc * Math.cos(a), h - rc + rc * Math.sin(a)]); }
  pts.push([len, 0]);
  return S.tube(pts.map(([a, b]) => map(a, b)), ROD, material, { sharp: true, seg: 90, radial: 12 });
}

/** Repère d'une porte : origine au bas de sa ligne de pentures, Y le long de la pente, Z vers l'extérieur. */
export function doorFrame(THREE, s, angle) {
  const m = new THREE.Matrix4().makeTranslation(0, YK, D / 2);
  m.multiply(new THREE.Matrix4().makeRotationX(-TILT));
  m.multiply(new THREE.Matrix4().makeTranslation((s * W) / 2, 0, 0));
  return m.multiply(new THREE.Matrix4().makeRotationY(s * angle));
}

const DW = W / 2 - 0.0015; // largeur d'une porte (24 po, jeu au joint)

const JEU = 0.004; // jeu autour des portes (photo), en haut et en bas ; un peu moins contre les côtés
// Fond des joints : noir mat ; la trace d'émission le garde hors de l'usure automatique du site, qui le pâlirait.
const OMBRE = new MeshStandardMaterial({ color: 0x0a0909, roughness: 1, emissive: 0x020101 });
OMBRE.name = 'black';

/** Porte : tôle de 24 × 39 po ; un liseré noir sous la tôle marque le jeu avec la caisse. */
function door(S, s, fermee) {
  const jx = 0.0025, x = (-s * (DW + jx)) / 2, w = DW - jx, h = L - 2 * JEU;
  // Fond noir des jeux : à l'écran et porte fermée seulement. Ouverte, la porte n'a pas de joint (photo du coffre ouvert).
  const noir = fermee && typeof document !== 'undefined', r = noir ? 0.03 : 0.004;
  const g = S.group(
    S.box(w, h, T / 2, ROUGE, { pos: [x, L / 2, (3 * T) / 4] }),
    S.box(w - r, h - r, T / 2, 'white', { pos: [x, L / 2, T / 4] }),
  );
  if (noir) {
    for (const y of [0.0075, L - 0.0075]) g.add(S.box(DW - 0.002, 0.0145, 0.0011, OMBRE, { pos: [(-s * DW) / 2, y, 0.0009] }));
    g.add(S.box(0.0145, L - 0.03, 0.0011, OMBRE, { pos: [-s * 0.0078, L / 2, 0.0009] }));
  }
  // Couvre-joint : plat de 1 1/4 × 1/4 po soudé au bord de la porte droite, sur toute la hauteur, qui recouvre
  // l'autre porte (visible sur la photo du coffre fermé ; épaisseur supposée, sous la barre de verrouillage).
  if (s > 0) {
    const xc = -W / 2 + 0.125 * IN, l = L - 0.012, zc = T + 0.12 * IN;
    g.add(S.box(1.25 * IN, l, 0.24 * IN, ROUGE, { pos: [xc, L / 2, zc], r: 0.002 }));
    // Bord libre : ombre du jeu sur la porte gauche ; bord soudé : cordon par bouts de 3 po.
    if (noir) {
      g.add(S.box(0.0045, l, 0.0012, OMBRE, { pos: [xc - 0.625 * IN - 0.0012, L / 2, T + 0.0004] }));
      for (const y of [0.0075, L - 0.0075]) g.add(S.box(0.05, 0.0145, 0.0011, OMBRE, { pos: [-W / 2, y, 0.0007] }));
    }
    for (let k = 0; k < 6; k++) { const y0 = 0.05 + (k * (l - 0.17)) / 5; g.add(S.weld([[xc + 0.625 * IN + 0.0012, y0, T + 0.0012], [xc + 0.625 * IN + 0.0012, y0 + 3 * IN, T + 0.0012]], 0.006, ROUGE)); }
  }
  return g;
}

/** Poignée de porte (détail 2) : tige de 3/4 po, 12 × 4 po, à 3 po du joint et à 12 po du bas. */
function handle(S, s) {
  // Longueur le long de la pente, pattes vers l'extérieur.
  const pied = (y) => S.weldRing(ROD, 0.006, ROUGE, { axis: 'z', pos: [0, y, 0.001] });
  return S.at(S.group(uRod(S, 12 * IN, 4 * IN, (a, b) => [0, a, b]), pied(0), pied(12 * IN)), [-s * (W / 2 - 3 * IN), 12 * IN, T]);
}

const BAR_Y = L - 12 * IN, BAR_T = 0.375 * IN; // barre du détail 3, à 12 po du haut des portes

const PAD = 0.25 * IN; // plaque de 1/4 po sous le bout de la barre
const BAR_PIVOT = [W / 2 - 5.75 * IN, BAR_Y, T]; // axe du pivot, dans le repère de la porte gauche

/**
 * Barre de verrouillage (détail 3) : plat de 13 × 1 1/2 × 3/8 po à fente, poignée de 6 × 3 po.
 * Elle tourne à plat sur la porte gauche autour du boulon de son bout gauche :
 * fermée (angle 0), elle chevauche le joint ; tournée de 180° par le haut, elle
 * repose en entier sur la porte gauche et libère les portes.
 * Repère de la porte gauche, origine du groupe sur l'axe du pivot.
 */
function latchBar(S, angle) {
  const bar = S.plate(13 * IN, 1.5 * IN, BAR_T, ROUGE, { cutouts: [[2.5 * IN, 0, 6 * IN, 0.5 * IN]], holes: [[-5.75 * IN, 0, 0.1875 * IN]], r: 0.002 });
  bar.rotation.x = Math.PI / 2;
  const u = uRod(S, 6 * IN, 3 * IN, (a, b) => [a, 0, b]);
  const g = S.group(S.at(S.group(bar, S.at(u, [-0.5 * IN, 0, BAR_T / 2])), [5.75 * IN, 0, PAD + BAR_T / 2]));
  g.rotation.z = angle;
  return S.at(g, BAR_PIVOT);
}

/** Plaque de 1/4 po percée à 3/8 po (repères 2 et 3 du détail 3), à plat sur l'axe du pivot, à la hauteur z. */
function pivotPlate(S, h, z) {
  const m = S.plate(1.5 * IN, h, 0.25 * IN, ROUGE, { holes: [[0, 0, 0.1875 * IN]] });
  m.rotation.x = Math.PI / 2;
  return S.at(S.group(m), [BAR_PIVOT[0], BAR_Y, T + z + 0.125 * IN]);
}

/** Boulon de 3/8 po du pivot de la barre : tige à travers les plaques et la barre, tête hexagonale. */
function pivotBolt(S) {
  const len = 2 * PAD + BAR_T + 0.002;
  return S.at(S.group(
    S.cyl(0.1875 * IN - 0.0004, len, ROUGE, { axis: 'z', pos: [0, 0, len / 2], seg: 12 }),
    S.cyl(0.33 * IN, 0.006, ROUGE, { axis: 'z', pos: [0, 0, len + 0.003], seg: 6 }),
  ), BAR_PIVOT);
}

/** Fer angle de 1/4 po, 2 × 2 po, aile de 3/4 po (repère 1 du détail 3) : appui sous la barre fermée, sur la porte gauche à 3 po du joint. */
function angleRest(S) {
  const t = 0.25 * IN;
  return S.at(S.group(
    S.box(2 * IN, 2 * IN, t, ROUGE, { pos: [0, -1 * IN, t / 2] }),
    S.box(2 * IN, t, 0.75 * IN, ROUGE, { pos: [0, -t / 2, 0.375 * IN] }),
  ), [W / 2 - 3 * IN, BAR_Y - 0.75 * IN - 0.001, T]);
}

/**
 * Penture (forme relevée sur la photo) : axe de 1/2 po à bouts sortants, chape à deux oreilles soudée au bord de la
 * porte (elle suit l'ouverture), douille au milieu et sa patte soudées au côté du coffre.
 */
function hinge(S, s, y, angle) {
  const r = 0.0065, ro = 0.0115, z = 0.011, h = 3 * IN, e = 0.009;
  const leaf = S.group();
  for (const k of [-1, 1]) {
    const yo = k * (h / 2 - e / 2);
    leaf.add(
      S.cyl(ro, e, ROUGE, { pos: [0, yo, 0], seg: 18 }),
      S.box(0.034, e, 0.013, ROUGE, { pos: [-s * 0.02, yo, -0.001], r: 0.0015 }),
      S.weld([[-s * 0.012, yo - k * e * 0.55, T - z + 0.001], [-s * 0.036, yo - k * e * 0.55, T - z + 0.001]], 0.005, ROUGE),
    );
  }
  leaf.rotation.y = s * angle;
  leaf.position.set(s * 0.006, 0, z);
  return S.at(S.group(
    S.cyl(r, h + 0.022, ROUGE, { pos: [s * 0.006, 0, z], seg: 16 }),
    S.cyl(ro, h - 2 * e - 0.003, ROUGE, { pos: [s * 0.006, 0, z], seg: 18 }),
    S.box(0.006, h - 2 * e - 0.003, 0.045, ROUGE, { pos: [s * 0.003, 0, -0.016], r: 0.0015 }),
    ...[-1, 1].map((k) => S.weld([[s * 0.002, k * (h / 2 - e - 0.001), 0], [s * 0.002, k * (h / 2 - e - 0.001), -0.036]], 0.005, ROUGE)),
    leaf,
  ), [0, y, 0]);
}

/** Support à crochets, à l'intérieur de la porte gauche (photo). */
function hookPlate(S) {
  const x0 = 0.3, y = 0.6;
  const g = S.group(S.box(0.26, 0.07, 0.003, 'white', { pos: [x0, y, -0.0015] }));
  for (let i = 0; i < 4; i++) {
    const x = x0 - 0.09 + i * 0.06;
    g.add(S.box(0.014, 0.004, 0.035, 'white', { pos: [x, y - 0.02, -0.0175] }), S.box(0.014, 0.022, 0.004, 'white', { pos: [x, y - 0.011, -0.035] }));
  }
  return g;
}

const DRAWER = { x: -0.1, w: 0.58, h: 0.1, d: 0.38, zf: ZB + SH_D };

/** Tiroir suspendu sous la tablette du bas, avec poignée et loquet (photo). */
function drawer(S) {
  const { w, h, d } = DRAWER, t = 0.003;
  return S.group(
    S.box(w, t, d, 'white', { pos: [0, t / 2, -d / 2] }),
    S.box(w, h, t, 'white', { pos: [0, h / 2, -t / 2] }),
    S.box(w, h - 0.01, t, 'white', { pos: [0, h / 2, -d + t / 2] }),
    S.box(t, h - 0.01, d, 'white', { pos: [w / 2 - t / 2, h / 2, -d / 2] }),
    S.box(t, h - 0.01, d, 'white', { pos: [-w / 2 + t / 2, h / 2, -d / 2] }),
    S.tube([[-0.075, h / 2, 0], [-0.075, h / 2, 0.035], [0.075, h / 2, 0.035], [0.075, h / 2, 0]], 0.006, 'white', { sharp: true, radial: 8 }),
    S.box(0.02, 0.05, 0.006, 'white', { pos: [-w / 2 + 0.03, h - 0.02, 0.003] }),
    S.cyl(0.006, 0.014, 'white', { axis: 'z', pos: [-w / 2 + 0.03, h - 0.005, 0.008], seg: 10 }),
  );
}

/** Glissière du tiroir : cornière pendue sous la tablette (photo). */
function slide(S, s) {
  const { h, d } = DRAWER, t = 0.004;
  return S.group(
    S.box(t, h + 0.012, d, 'white', { pos: [0, -(h + 0.012) / 2, 0] }),
    S.box(0.022, t, d, 'white', { pos: [-s * 0.011, -(h + 0.012) + t / 2, 0] }),
  );
}

/** Métal déployé : losanges en feuillards croisés, dans le plan XY, de 0 à w et de 0 à h. */
function expanded(S, w, h, pitch = 0.024) {
  const bars = [];
  for (const dir of [1, -1]) {
    for (let c = -h + pitch / 2; c < w; c += pitch) {
      const x0 = Math.max(c, 0), x1 = Math.min(w, c + h), len = (x1 - x0) * Math.SQRT2;
      if (len < 0.008) continue;
      const xm = (x0 + x1) / 2, ym = xm - c;
      const b = S.box(len, 0.003, 0.002, 'white', { pos: [dir > 0 ? xm : w - xm, ym, 0] });
      b.rotation.z = (dir * Math.PI) / 4;
      bars.push(b);
    }
  }
  return S.merged(bars, 'white');
}

/** Panier au bas à droite : caisson ouvert sur le dessus, bas en métal déployé. */
function basket(S) {
  const w = 0.2, d = 0.28, h = 0.4, band = 0.14, t = 0.003, hm = h - band;
  const g = S.group(
    S.box(w, t, d, 'white', { pos: [0, t / 2, 0] }),
    // Bandeau plein du haut (quatre faces).
    S.box(w, band, t, 'white', { pos: [0, h - band / 2, d / 2] }), S.box(w, band, t, 'white', { pos: [0, h - band / 2, -d / 2] }),
    S.box(t, band, d, 'white', { pos: [-w / 2, h - band / 2, 0] }), S.box(t, band, d, 'white', { pos: [w / 2, h - band / 2, 0] }),
  );
  // Montants d'angle.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(S.box(0.02, hm, 0.02, 'white', { pos: [sx * (w / 2 - 0.01), hm / 2, sz * (d / 2 - 0.01)] }));
  g.add(S.at(expanded(S, w, hm), [-w / 2, 0, d / 2]));
  const side = expanded(S, d, hm);
  side.rotation.y = Math.PI / 2;
  g.add(S.at(side, [-w / 2, 0, d / 2]));
  return g;
}

const LOGO_W = 20 * IN, LOGO_H = (LOGO_W * 109) / 277; // proportions du logo du cartouche (dessin 0102803)
let logoMaterial = null, bordMaterial = null;

/** Contour de l'autocollant (photo) : bande large du mot ROGER, et un pavé plus étroit au-dessus et au-dessous ; e : marge. */
function contourLogo(e) {
  const a = LOGO_W / 2 + e, x0 = -0.295 * LOGO_W - e, x1 = 0.272 * LOGO_W + e, h = LOGO_H / 2 + e;
  const y1 = 0.27 * LOGO_H + e * 0.6, y0 = -0.27 * LOGO_H - e * 0.6;
  const p = [[-a, y0], [x0, y0], [x0, -h], [x1, -h], [x1, y0], [a, y0], [a, y1], [x1, y1], [x1, h], [x0, h], [x0, y1], [-a, y1]];
  // Coins sortants arrondis.
  const r = 0.007, out = [];
  p.forEach((q, i) => {
    const u = p[(i + p.length - 1) % p.length], v = p[(i + 1) % p.length];
    const du = [Math.sign(u[0] - q[0]), Math.sign(u[1] - q[1])], dv = [Math.sign(v[0] - q[0]), Math.sign(v[1] - q[1])];
    for (let k = 0; k <= 3; k++) {
      const t = k / 3;
      out.push([0, 1].map((c) => q[c] + r * (du[c] * (1 - t) ** 2 + dv[c] * t ** 2)));
    }
  });
  return out;
}

/** Logo Machines Roger International : image du cartouche du dessin 0102803, sur l'autocollant découpé de la photo (liseré gris). */
function decal(api) {
  const { S, THREE } = api;
  if (!logoMaterial) {
    bordMaterial = new THREE.MeshStandardMaterial({ color: 0xb9bdbf, roughness: 0.4, metalness: 0.2 });
    bordMaterial.name = 'logo-bord';
    logoMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0 });
    logoMaterial.name = 'logo';
    // Hors navigateur (contrôle et export dans Node), l'image n'est pas chargée ici :
    // l'export pour moteur de jeu l'incorpore lui-même (scripts/export-coffre-jeu.mjs).
    if (typeof document !== 'undefined') {
      logoMaterial.map = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}equipment/coffre-dd/logo.png`);
      logoMaterial.map.colorSpace = THREE.SRGBColorSpace;
      logoMaterial.map.anisotropy = 8;
    } else logoMaterial.color.set(0x111111);
  }
  const g = S.group(S.extrude(contourLogo(0.016), 0.0006, bordMaterial));
  g.children[0].position.z = 0.0005;
  g.add(S.at(S.group(S.extrude(contourLogo(0.01), 0.0006, 'black')), [0, 0, 0.0012]));
  const geo = new THREE.ShapeGeometry(new THREE.Shape(contourLogo(0).map(([x, y]) => new THREE.Vector2(x, y))));
  const uv = geo.getAttribute('uv'), q = geo.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, q.getX(i) / LOGO_W + 0.5, q.getY(i) / LOGO_H + 0.5);
  const face = new THREE.Mesh(geo, logoMaterial);
  face.position.z = 0.0022;
  g.add(face);
  return g;
}

/**
 * Support de tube D-D (dessin 0102803) : berceau en Y de 3/4 po, base de
 * 8 × 3 × 1/2 po à quatre trous, gousset de 1/2 po ; 17 1/2 po de haut.
 * Repère : plaque du berceau dans le plan XY, base posée en y = 0, gousset vers +Z.
 * Le rayon du berceau (4 po) et les trous de la base sont mesurés sur le dessin à l'échelle.
 */
function P03(api) {
  const S = api.S;
  const cy = 16.5, ro = 6, ri = 4, hw = 1.5, tb = 0.5, tp = 0.75;
  const pts = [[-hw, tb], [hw, tb]];
  const arc = (cx, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  const a = Math.asin(hw / ro); // raccord du montant de 3 po au rayon extérieur
  arc(0, ro, -Math.PI / 2 + a, 0, 20);
  arc(5, 1, 0, Math.PI, 10);
  arc(0, ri, 0, -Math.PI, 36);
  arc(-5, 1, 0, Math.PI, 10);
  arc(0, ro, Math.PI, Math.PI * 1.5 - a, 20);
  const zp = -1.5 + tp / 2; // la plaque affleure le bord arrière de la base
  const fork = S.at(S.extrude(pts.map(([x, y]) => [x * IN, y * IN]), tp * IN, ROUGE), [0, 0, zp * IN]);
  const holes = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) holes.push([sx * 3.5 * IN, sz * 1 * IN, 0.28 * IN]);
  const base = S.at(S.plate(8 * IN, 3 * IN, tb * IN, ROUGE, { holes, r: 0.25 * IN }), [0, (tb / 2) * IN, 0]);
  const z0 = zp + tp / 2;
  const gusset = cheek(S, [[z0, tb], [1.5, tb], [1.5, tb + 0.1], [z0 + 0.25, 11.5], [z0, 11.5]].map(([z, y]) => [z * IN, y * IN]), 0.5 * IN, ROUGE, 0);
  // Soudures de 1/2 po du dessin : tout le tour du pied du berceau, et des deux côtés du gousset (au pied et au dos).
  const c = 0.3, xf = hw + 0.04, zg = 0.25 + 0.04, za = zp - tp / 2, po = (pts) => pts.map((q) => q.map((v) => v * IN));
  const pied = S.weld(po([[-xf, tb, za], [xf, tb, za], [xf, tb, z0], [-xf, tb, z0]]), c * IN, ROUGE, { closed: true });
  const flancs = [-1, 1].map((k) => S.weld(po([[k * zg, tb + 0.05, 1.45], [k * zg, tb + 0.05, z0], [k * zg, 11.3, z0]]), c * IN, ROUGE));
  api.part('1', S.group(fork, pied), [0, 0.12, -0.2]);
  api.part('2', base, [0, -0.15, 0]);
  api.part('3', S.group(gusset, ...flancs), [0, 0.05, 0.25]);
  return { view: { dir: [0.9, 0.4, 1.2] } };
}

/**
 * Boîte à clés (dessin Foresco C16062863 « BOITE CLE ») : plaque en trapèze de
 * 9 3/16 po au haut et 4 po de haut, deux cornières en V qui forment avec elle
 * deux glissières inclinées ; 2 1/4 po de profond hors tout.
 * Repère : plaque dans le plan XY, dos en z = 0, haut en y = 0.
 * L'épaisseur (1/4 po), la largeur du bas et l'angle sont mesurés sur le dessin à l'échelle.
 */
function P04(api) {
  const S = api.S;
  const top = 9.1875 / 2, bot = 2.285, hgt = 4, t = 0.25, y0 = -0.5625, deep = 2;
  const k = (top - bot) / hgt; // pente des bords
  const xo = (y) => -(top + y * k); // bord gauche de la plaque à la hauteur y
  const mm = (pts) => pts.map(([x, y]) => [x * IN, y * IN]);
  api.part('1', S.at(S.extrude(mm([[-top, 0], [top, 0], [bot, -hgt], [-bot, -hgt]]), t * IN, ROUGE), [0, 0, (t / 2) * IN]), [0, 0, -0.08]);
  const th = t * Math.hypot(1, k), face = -xo(-hgt); // épaisseur et largeur de face mesurées à l'horizontale
  for (const [ref, s] of [['2', 1], ['3', -1]]) {
    const wall = [[xo(y0), y0], [xo(y0) + th, y0], [xo(-hgt) + th, -hgt], [xo(-hgt), -hgt]];
    const front = [[xo(y0), y0], [xo(y0) + face, y0], [xo(-hgt) + face, -hgt], [xo(-hgt), -hgt]];
    const sx = (pts) => mm(pts.map(([x, y]) => [s * x, y]));
    const g = S.group(
      S.at(S.extrude(sx(wall), (deep - t) * IN, ROUGE), [0, 0, (t + (deep - t) / 2) * IN]),
      S.at(S.extrude(sx(front), t * IN, ROUGE), [0, 0, (deep + t / 2) * IN]),
    );
    api.part(ref, g, [s * -0.07, 0, 0.08]);
  }
  return { view: { dir: [0.7, 0.5, 1.2] } };
}

/**
 * Coffre complet. open : angle d'ouverture des portes [gauche, droite] en
 * radians ; extras : ajouts visibles sur la photo du coffre ouvert.
 */
export function build(api, open, extras) {
  const S = api.S;
  const seen = new Set();
  const SALES = new Set(['1', '3', '5', '6', '10']); // grandes tôles : saleté dessinée
  const put = (ref, obj, explode) => {
    if (SALES.has(ref)) crotter(obj, api.THREE);
    api.part(ref, obj, explode, { noLabel: seen.has(ref) });
    seen.add(ref);
  };
  const n = [0, Math.sin(TILT), Math.cos(TILT)]; // normale des portes
  const out = (k, dx = 0) => [dx, n[1] * k, n[2] * k];
  /** Pièce posée dans le repère d'une porte. */
  const onDoor = (obj, s, angle) => {
    const g = S.group(obj);
    g.applyMatrix4(doorFrame(api.THREE, s, angle));
    return g;
  };

  // Tôles du plan de coupes.
  put('1', panel(S, [W, H - Y0, T], [0, (H + Y0) / 2, -D / 2 + T / 2], 2, -1), [0, 0, -0.55]);
  put('2', panel(S, [W, T, D], [0, Y0 + T / 2, 0], 1, -1), [0, -0.3, 0]);
  for (const s of [-1, 1]) put('3', S.group(side(S, s), ...joints(S, s)), [s * 0.55, 0, 0]);
  put('4', panel(S, [W, T, ZT + D / 2], [0, H - T / 2, (ZT - D / 2) / 2], 1, 1), [0, 0.5, 0]);
  put('5', panel(S, [W, YK - Y0, T], [0, (YK + Y0) / 2, D / 2 - T / 2], 2, 1), [0, 0, 0.6]);

  // Tablettes : fond de 16 po, devant de 4 po, divisions de 16 × 12 po (cases de 16 po).
  const t = T / 2, zf = ZB + SH_D;
  for (const [k, y] of [[0, YA], [1, YB]]) {
    put('7', S.box(WI, t, SH_D, 'white', { pos: [0, y - t / 2, ZB + SH_D / 2] }), [0, k ? -0.12 : 0.02, 0.05]);
    put('8', S.box(WI, LIP, t, 'white', { pos: [0, y + LIP / 2, zf + t / 2] }), [0, k ? -0.12 : 0.02, 0.4]);
    for (const sx of [-1, 1]) {
      put('9', S.box(t, DIV_H - t - 0.001, SH_D, 'white', { pos: [sx * 8 * IN, y + (DIV_H - t) / 2, ZB + SH_D / 2] }), [0, k ? 0.02 : 0.16, 0.05]);
    }
  }

  for (const s of [-1, 1]) put('10', S.at(baseTube(S), [s * 18 * IN, 0, 0]), [0, -0.55, 0]);
  for (const s of [-1, 1]) put('12', S.at(S.group(liftLug(S), ...[-1, 1].map((k) => S.weld([[k * 0.1875 * IN, 0.001, -2.9 * IN], [k * 0.1875 * IN, 0.001, 2.9 * IN]], 0.007, ROUGE))), [s * (W / 2 - 0.1875 * IN), H, ZT - 3 * IN]), [0, 0.8, 0]);

  for (const s of [-1, 1]) {
    const a = open[s < 0 ? 0 : 1];
    const dx = s * (0.3 + 0.3 * Math.sin(a));
    put('6', onDoor(door(S, s, !a), s, a), out(0.7, dx));
    put('13', onDoor(handle(S, s), s, a), out(1.0, dx));
    for (const y of [5 * IN, L - 5 * IN]) put('11', onDoor(hinge(S, s, y, a), s, 0), [s * 0.8, 0, 0]);
  }
  // Détail 3 : la barre tourne à plat sur la porte gauche autour du boulon de
  // son bout gauche. Portes ouvertes, elle est montrée tournée de 180°.
  const aG = open[0], aD = open[1];
  const dxG = -(0.3 + 0.3 * Math.sin(aG));
  put('14', onDoor(latchBar(S, aG > 0 ? Math.PI : 0), -1, aG), out(1.3, dxG));
  put('15', onDoor(angleRest(S), -1, aG), out(0.95, dxG));
  put('16', onDoor(pivotPlate(S, 1.5 * IN, PAD + BAR_T), -1, aG), out(1.5, dxG - 0.12));
  put('17', onDoor(pivotPlate(S, 2 * IN, 0), -1, aG), out(0.9, dxG - 0.12));
  put('24', onDoor(pivotBolt(S), -1, aG), out(1.7, dxG - 0.12));

  // Support de tube D-D sur le dessus, à gauche : berceau en travers du coffre
  // (tube couché dans la largeur), gousset vers le centre.
  const sup = api.sub('P03', { inPlace: true });
  sup.rotation.y = Math.PI / 2;
  put('23', S.at(sup, [-W / 2 + 3 * IN, H, -D / 2 + 8 * IN]), [-0.25, 0.9, 0]);

  // Boîte à clés sur le côté gauche du coffre, vers le bas (d'après la photo), glissières ouvertes vers le haut.
  const box = api.sub('P04', { inPlace: true });
  box.rotation.y = -Math.PI / 2;
  put('25', S.at(box, KEY_BOX), [-0.5, 0, 0]);

  put('18', S.at(decal(api), [0, Y0 + (YK - Y0) / 2, D / 2]), [0, 0, 0.9]);

  // Crochet double sur le côté gauche, vers le haut et l'arrière, avec la masse
  // de 10 lb suspendue par la tête ; marteau dans la boîte à clés, la tête
  // coincée entre les cornières (liste de matériel du coffre 629).
  put('26', S.at(crochet(S), HOOK), [-0.45, 0.1, 0]);
  const m10 = { a: 2.25 * IN, len: 6 * IN, hl: 30 * IN, hr: 0.7 * IN };
  put('38', S.at(masse(S, m10), [HOOK[0] - 1.6 * IN, HOOK[1] + 0.25 * IN + m10.a / 2, HOOK[2]]), [-0.75, 0.25, 0]);
  put('36', S.at(marteau(S), [KEY_BOX[0] - 1.125 * IN, KEY_BOX[1] - 3.2 * IN, KEY_BOX[2]]), [-0.75, 0.2, 0]);
  if (!extras) return;
  put('19', S.at(drawer(S), [DRAWER.x, YB - t - DRAWER.h - 0.006, DRAWER.zf]), [0, -0.12, 0.9]);
  for (const s of [-1, 1]) {
    put('20', S.at(slide(S, s), [DRAWER.x + s * (DRAWER.w / 2 + 0.004), YB - t, DRAWER.zf - DRAWER.d / 2]), [s * 0.1, -0.12, 0.45]);
  }
  put('21', S.at(basket(S), [W / 2 - T - 0.105, Y0 + T, D / 2 - T - 0.15]), [0, 0.15, 1.2]);
  put('22', onDoor(hookPlate(S), -1, aG), out(0.4, dxG));
  contents(api, put);
}

/**
 * Premières pièces de la liste de matériel du coffre 629 (calibre N), posées
 * dans le coffre. L'emplacement de chaque pièce n'est pas documenté : têtes et
 * overshot couchés sur le fond, petites pièces dans les cases de la tablette du bas.
 */
function contents(api, put) {
  const { S, THREE } = api;
  /** Pose un objet centré en x et z, appuyé en y ; debout : son axe (X) mis à la verticale. */
  const place = (obj, [x, y, z], debout = false) => {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const g = S.group(obj);
    obj.position.sub(c);
    if (debout) g.rotation.z = Math.PI / 2;
    g.position.set(x, y + (debout ? size.x : size.y) / 2, z);
    return g;
  };
  const floor = Y0 + T, shelf = YB;
  // Deux têtes Excore complètes et l'overshot pump-in, couchés sur le fond.
  put('30', place(api.sub('E077', { quality: 0.5 }), [-0.14, floor, -0.02]), [0, 0.1, 1.5]);
  put('30', place(api.sub('E077', { quality: 0.5 }), [-0.14, floor, 0.1]), [0, 0.25, 1.5]);
  put('31', place(api.sub('E080', { quality: 0.5 }), [-0.14, floor, 0.24]), [0, 0.4, 1.5]);
  // Petites pièces du carottier NU Excore, tirées de son modèle (repères de la page P076).
  const barrel = api.sub('E076', { quality: 0.5 });
  const piece = (ref) => barrel.userData.parts.find((o) => o.userData.partRef === ref);
  const row = (ref, src, n, x0, z, dx) => {
    for (let i = 0; i < n; i++) put(ref, place(i ? piece(src).clone() : piece(src), [x0 + i * dx, shelf, z], true), [0, 0.1, 0.9]);
  };
  const zc = ZB + SH_D / 2;
  row('32', '14', 4, -0.12, zc + 0.06, 0.08); // core lifters
  row('33', '15', 2, -0.08, zc - 0.07, 0.16); // core lifter cases
  row('34', '13', 2, 0.29, zc + 0.06, 0.1); // stop rings
  row('35', '9', 1, 0.34, zc - 0.07, 0); // landing ring
  // Masse de 2 lb couchée dans la case de gauche de la tablette du bas.
  const m2 = masse(S, { a: 1.5 * IN, len: 3.75 * IN, hl: 9 * IN, hr: 0.55 * IN });
  m2.rotation.set(0, 0, Math.PI / 2); // manche vers la droite, tête d'avant en arrière
  put('37', S.at(S.group(m2), [-0.52, shelf + 0.75 * IN, zc]), [0, 0.1, 0.9]);
}

/** Coffre fermé, tôle par tôle (dessin 087). */
function P01(api) {
  build(api, [0, 0], false);
  return { view: { dir: [0.75, 0.5, 1.25] } };
}

/** Coffre ouvert : tablettes du dessin et ajouts visibles sur la photo. */
function P02(api) {
  build(api, [1.95, 1.7], true);
  return { view: { dir: [0.35, 0.45, 1.3] } };
}

/** Cotes utiles à l'export pour moteur de jeu (pivots et courses). */
export const RIG = {
  barPivot: BAR_PIVOT, // axe du pivot de la barre, dans le repère de la porte gauche
  drawer: [DRAWER.x, YB - T / 2 - DRAWER.h - 0.006, DRAWER.zf], // origine du tiroir (façade)
  drawerTravel: DRAWER.d - 0.05,
  support: [-W / 2 + 3 * IN, H, -D / 2 + 8 * IN],
  keyBox: KEY_BOX,
  size: { W, D, H, Y0, YK, ZT, T, L, TILT },
};

export default { P01, P02, P03, P04, ...EPIROC };
