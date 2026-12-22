// Rack de boîtes à carottes (core box) : plate-forme d'acier à passages de
// fourche, bordée de chaque côté par deux arceaux de tube séparés (chacun :
// deux montants, une traverse haute, une diagonale) ; les côtés ne sont pas
// continus (précision du client). On y empile les boîtes à carottes pleines.
// Reconstitué d'après une photo du client, prise sous terre (P01) : la photo
// ne montre qu'une portion du rack. Aucun plan, aucune cote publiée.
//
// Donné par le client : une boîte à carottes fait au moins 1,5 m de long
// (seule cote sûre, elle sert d'échelle à tout le reste) ; il entre cinq boîtes
// de large dans le rack, jusqu'à huit de haut (la photo en montre quatre) ;
// les côtés ne sont pas continus.
//
// Relevé sur la photo, à cette échelle (à ± 10 % environ) : les boîtes sont
// couchées en travers, en colonnes côte à
// côte entre les arceaux ; les colonnes visibles ont quatre boîtes et sont
// décalées d'une colonne à l'autre ; arceaux bleus d'environ 0,5 m de large.
// Précisé par le client (2026-11-25) : le rack est bleu au complet (plate-forme
// comprise) ; deux passages de fourche, en travers des boîtes (d'un côté à
// l'autre du rack, sous les arceaux).
//
// Boîte : celle de la table à carottes de la visite (donnée par le client le
// 2026-11-25). Supposé : les sections des tubes, l'épaisseur de la tôle, le sens de la
// diagonale des arceaux que la photo ne montre pas en entier, l'entraxe et la
// section des passages de fourche.
//
// Repère : X dans la largeur du rack (d'un côté à l'autre), Y vers le haut
// (sol à 0), Z le long des boîtes, +Z du côté des bouts de boîtes visibles sur
// la photo. Cotes en millimètres, modèle en mètres.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';
import { setQuality } from '../../viewer/shapes.js';
import { carteSale, uvPosition, salir } from '../plancher-dd/matieres.js';

const MM = 0.001;
export const IN = 25.4;

// ------------------------------------------------------------------ cotes (mm)

/**
 * Boîte à carottes de bois : la boîte de la table à carottes de la visite (demande du client, 2026-11-25 : « prend celles qu'on
 * utilise sur la table à core ») : 1,50 m de long, 197 mm de large, 60 mm de haut, 3 rangées NQ (canal de 51 mm, lattes de 9 mm,
 * côtés de 13 mm). Le couvercle reste supposé.
 */
export const BOITE = {
  long: 1500, // donnée par le client (minimum)
  large: 197, // boîte de la table à carottes : 3 × 51 + 2 × 9 + 2 × 13
  haut: 60, // boîte de la table à carottes
  rangees: 3, // NQ
  paroi: 13, // côtés et bouts
  fond: 6,
  separation: 9,
  couvercle: 6, // supposé
};
/**
 * Empilement, rack plein : cinq colonnes côte à côte, jusqu'à huit boîtes de haut (donnés par le client ;
 * la photo en montre quatre). Décalage en Z de chaque colonne relevé sur la photo (colonnes cachées : supposé).
 */
export const PILE = { colonnes: 5, etages: 8, visibles: 4, jeu: 10, decalage: [-45, 0, 45, 15, -25] };

/** Tube carré des arceaux et tube de la diagonale (supposés). */
export const TUBE = { cote: 2 * IN, diagonale: 1.5 * IN };
/** Plate-forme : cadre de tube rectangulaire couvert d'une tôle (sections supposées). */
export const BASE = {
  jeuCote: 30, // jeu entre la pile et les arceaux
  profond: 1600, // le long des boîtes : 1,5 m plus le décalage des colonnes
  cadre: { haut: 3 * IN, large: 2 * IN },
  tole: 3 / 16 * IN,
};
/**
 * Passages de fourche sous la plate-forme : deux, en travers des boîtes (le long de X), donnés par le client
 * (2026-11-25 : « les trous des fourches sont dans l'autre sens, pas 3 mais 2 »). Entraxe et section supposés.
 */
export const FOURCHE = { large: 7 * IN, haut: 3 * IN, paroi: 3 / 16 * IN, entraxe: 800, nombre: 2 };
/** Positions en Z des passages de fourche (mm), rack centré. */
export const passages = () => Array.from({ length: FOURCHE.nombre }, (_, i) => (i - (FOURCHE.nombre - 1) / 2) * FOURCHE.entraxe);
/** Arceaux : hauteur au-dessus de la tôle et largeur hors tout, le long des boîtes (relevées sur la photo) ; deux par côté. */
export const CADRE = { haut: 800, large: 500, parCote: 2 };

/** Largeur de la pile de boîtes. */
export const largeurPile = () => PILE.colonnes * BOITE.large + (PILE.colonnes - 1) * PILE.jeu;
/** Largeur hors tout de la plate-forme (d'un côté à l'autre, tubes compris). */
export const largeurBase = () => largeurPile() + 2 * BASE.jeuCote + 2 * TUBE.cote;
/** Hauteur du dessus de la tôle au-dessus du sol. */
export const dessusTole = () => FOURCHE.haut + BASE.cadre.haut + BASE.tole;
/** Hauteur d'une boîte fermée. */
export const hautBoite = () => BOITE.haut + BOITE.couvercle;
/** Largeur d'une rangée (le logement de la carotte). */
export const largeurRangee = () => (BOITE.large - 2 * BOITE.paroi - (BOITE.rangees - 1) * BOITE.separation) / BOITE.rangees;
/** Encombrement du rack (mm). */
export function horsTout() {
  return { large: largeurBase(), profond: BASE.profond, haut: dessusTole() + CADRE.haut };
}
/** Nombre de boîtes du modèle. */
export const nombreBoites = () => PILE.colonnes * PILE.etages;

// ------------------------------------------------------------------ pièces

/** Axe des veines du bois (le plus long côté), en attribut de la géométrie. */
function veines(mesh, axe) {
  const g = mesh.geometry;
  if (!g || g.getAttribute('aGrain')) return mesh;
  const v = [0, 0, 0];
  v[axe] = 1;
  const n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set(v, i * 3);
  g.setAttribute('aGrain', new THREE.BufferAttribute(a, 3));
  return mesh;
}

/** Pavé de x0 à x1, y0 à y1, z0 à z1 (mm). */
function pave(S, x0, x1, y0, y1, z0, z1, matiere, r = 0) {
  return S.box((x1 - x0) * MM, (y1 - y0) * MM, (z1 - z0) * MM, matiere, { r: r * MM, pos: [((x0 + x1) / 2) * MM, ((y0 + y1) / 2) * MM, ((z0 + z1) / 2) * MM] });
}
/** Planche de bois : pavé dont les veines suivent le plus long côté. */
function planche(S, x0, x1, y0, y1, z0, z1, matiere) {
  const t = [x1 - x0, y1 - y0, z1 - z0];
  return veines(pave(S, x0, x1, y0, y1, z0, z1, matiere), t.indexOf(Math.max(...t)));
}

/** Repère 1 : plate-forme (cadre de tube, traverses, tôle). Origine au centre, dessous du cadre à y = 0. */
function plateForme(S, matiere) {
  const W = largeurBase() / 2, D = BASE.profond / 2, h = BASE.cadre.haut, l = BASE.cadre.large;
  const g = S.group(
    pave(S, -W, W, 0, h, D - l, D, matiere, 4),
    pave(S, -W, W, 0, h, -D, -D + l, matiere, 4),
    pave(S, -W, -W + l, 0, h, -D + l, D - l, matiere, 4),
    pave(S, W - l, W, 0, h, -D + l, D - l, matiere, 4),
    // Deux traverses sous la tôle, au tiers de la profondeur.
    pave(S, -W + l, W - l, 0, h, -D / 3 - l / 2, -D / 3 + l / 2, matiere, 4),
    pave(S, -W + l, W - l, 0, h, D / 3 - l / 2, D / 3 + l / 2, matiere, 4),
    pave(S, -W, W, h, h + BASE.tole, -D, D, matiere),
  );
  return g;
}

/** Repère 2 : passage de fourche, tube rectangulaire le long de X (en travers des boîtes). Origine au centre, dessous à y = 0. */
function passage(S, matiere) {
  const w = FOURCHE.large, h = FOURCHE.haut, e = FOURCHE.paroi;
  const contour = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => [x * MM, y * MM]);
  const trou = [[-w / 2 + e, e], [w / 2 - e, e], [w / 2 - e, h - e], [-w / 2 + e, h - e]].map(([x, y]) => [x * MM, y * MM]);
  const p = S.extrude(contour, largeurBase() * MM, matiere, { holes: [trou] });
  p.rotation.y = Math.PI / 2; // tube dessiné le long de Z, tourné le long de X
  return S.group(p);
}

/** Repère 3 : montant d'un arceau, debout sur la tôle. */
function montant(S, matiere) {
  const c = TUBE.cote / 2;
  const g = S.group(pave(S, -c, c, 0, CADRE.haut - TUBE.cote, -c, c, matiere, 3));
  // Cordon d'angle au pied, tout le tour, sur la tôle.
  const e = (c - 1) * MM, y = 1.5 * MM;
  g.add(S.weld([[-e, y, -e], [e, y, -e], [e, y, e], [-e, y, e]], 7 * MM, matiere, { closed: true }));
  // Et en tête, sous la traverse haute.
  const q = setQuality(0.4), yh = (CADRE.haut - TUBE.cote) * MM;
  g.add(S.weld([[-e, yh, -e], [e, yh, -e], [e, yh, e], [-e, yh, e]], 6 * MM, matiere, { closed: true }));
  setQuality(q);
  return g;
}

/** Repère 4 : traverse haute d'un arceau, posée sur ses deux montants. */
function traverse(S, matiere) {
  const c = TUBE.cote / 2, D = CADRE.large / 2;
  return S.group(pave(S, -c, c, CADRE.haut - TUBE.cote, CADRE.haut, -D, D, matiere, 3));
}

/** Repère 5 : diagonale d'un arceau, du pied du montant avant à la tête du montant arrière. */
function diagonale(S, matiere) {
  const c = TUBE.cote, d = TUBE.diagonale / 2;
  const z0 = CADRE.large / 2 - c, z1 = -CADRE.large / 2 + c, y0 = 0, y1 = CADRE.haut - c;
  // Coupes droites contre la face des montants ; vy : épaisseur du tube mesurée à la verticale.
  const vy = (2 * d) / Math.cos(Math.atan2(y1 - y0, z0 - z1));
  const profil = [[z0, y0], [z0, y0 + vy], [z1, y1], [z1, y1 - vy]].map(([z, y]) => [z * MM, y * MM]);
  const p = S.extrude(profil, 2 * d * MM, matiere);
  p.rotation.y = -Math.PI / 2; // profil dessiné dans le plan (Z, Y)
  return S.group(p);
}

// Bois de chaque boîte (photo) : pin jaune sur les côtés et les bouts, plus ou moins vieilli d'une boîte à l'autre ;
// couvercles de contreplaqué grisés par la boue séchée, pas du même âge que leur boîte.
const TONS = [
  { woodPlaned: 0xc3b190, woodLight: 0xcdb07c, wood: 0xc49e64 },
  { woodPlaned: 0xb3a283, woodLight: 0xbd9e6c, wood: 0xb28c57 },
  { woodPlaned: 0xa89c89, woodLight: 0xc4a878, wood: 0xb79462 },
  { woodPlaned: 0xbbac94, woodLight: 0xb0946a, wood: 0xa58052 },
  { woodPlaned: 0xa19379, woodLight: 0xc8ae83, wood: 0xbe9a65 },
  { woodPlaned: 0xbda67c, woodLight: 0xb89c74, wood: 0x9d7d55 },
  { woodPlaned: 0x978d7d, woodLight: 0xa68d6a, wood: 0x92734b },
  { woodPlaned: 0xb0a28b, woodLight: 0xd0b587, wood: 0xc5a26d },
];
const boisTons = new Map();
let PIN = null;
/** Image à multiplier par la teinte du pin (navigateur seulement) : fil le long de u, nœuds, mains sales, éclaboussures. */
function cartePin() {
  if (PIN) return PIN;
  const c = document.createElement('canvas'), n = 1024;
  c.width = c.height = n;
  const x = c.getContext('2d');
  let a = 97;
  const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.7 ? '120,78,38' : '150,120,90'},${0.03 + 0.1 * r()})`; x.fillRect(r() * n - 60, r() * n, 120 + 700 * r(), 0.8 + 1.8 * r()); }
  const tache = (cx, cy, rx, ry, t, al) => { x.save(); x.translate(cx, cy); x.scale(1, ry / rx); const d = x.createRadialGradient(0, 0, 0, 0, 0, rx); d.addColorStop(0, `rgba(${t},${al})`); d.addColorStop(0.55, `rgba(${t},${al * 0.55})`); d.addColorStop(1, `rgba(${t},0)`); x.fillStyle = d; x.fillRect(-rx, -rx, 2 * rx, 2 * rx); x.restore(); };
  for (let i = 0; i < 26; i++) tache(r() * n, r() * n, 7 + 9 * r(), 4 + 5 * r(), '92,52,24', 0.65);
  for (let i = 0; i < 90; i++) tache(r() * n, r() * n, 20 + 90 * r(), 8 + 26 * r(), '104,98,90', 0.05 + 0.22 * r() ** 2);
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(84,80,74,${0.1 + 0.4 * r()})`; const q = 0.8 + 3 * r() ** 4; x.fillRect(r() * n, r() * n, q * 1.4, q); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return (PIN = { map: t });
}
/** Matière du bois `nom` dans le ton `t` (clone de la bibliothèque : la matière commune ne change pas). */
function bois(nom, t) {
  const cle = `${nom}|${t}`;
  if (!boisTons.has(cle)) {
    const m = mat(nom).clone();
    m.name = nom;
    m.color.setHex(TONS[t][nom]);
    if (typeof document !== 'undefined') Object.assign(m, nom === 'woodPlaned' ? carteSale() : cartePin());
    boisTons.set(cle, withFinish(m, nom === 'woodPlaned' ? 'woodPlaned' : 'wood'));
  }
  return boisTons.get(cle);
}
/** Saleté du bois : chaque pièce lit un autre endroit de l'image (n : numéro de la boîte). */
function saleBois(obj, n) {
  obj.traverse((o) => {
    if (!o.isMesh || o.material.name === 'woodDark') return;
    o.updateMatrix();
    uvPosition(o.geometry, 1.5, [n * 0.37 + o.position.x, n * 0.61 + o.position.y * 3, n * 0.83]);
  });
  return obj;
}
/** Tirage reproductible (0 à 1) pour la boîte n. */
const alea = (n, k = 0) => { const v = Math.sin(n * 127.1 + k * 311.7 + 3.7) * 43758.5453; return v - Math.floor(v); };

// Bout de la boîte, relevé sur la photo : une planche percée d'une demi-lune au droit de chaque rangée, en retrait du
// bord des côtés et du fond.
const BOUT = { retrait: 5, lune: { r: 11, y: 0.42 } };

/** Planche de bout d'une boîte, percée de demi-lunes (plat en bas) ; face extérieure en z = 0, vers +z. */
function bout(S, matiere) {
  const l = (BOITE.large - 2 * BOITE.paroi) / 2, h0 = BOITE.fond, h1 = BOITE.haut, r = BOUT.lune.r;
  const trous = [], y = h0 + (h1 - h0) * BOUT.lune.y;
  for (let i = 0; i < BOITE.rangees; i++) {
    const x = -l + largeurRangee() * (i + 0.5) + i * BOITE.separation, pts = [];
    for (let k = 0; k <= 7; k++) { const a = Math.PI - (k / 7) * Math.PI; pts.push([(x + r * Math.cos(a)) * MM, (y + r * Math.sin(a)) * MM]); }
    trous.push(pts);
  }
  const m = S.extrude([[-l, h0], [l, h0], [l, h1], [-l, h1]].map(([x, v]) => [x * MM, v * MM]), BOITE.paroi * MM, matiere, { holes: trous });
  m.position.z = (-BOITE.paroi / 2) * MM;
  return veines(m, 0);
}

/** Repère 6 : boîte à carottes ouverte (fond, côtés, bouts, séparations). Origine au centre, dessous à y = 0. */
function boite(S, t = 0) {
  const W = BOITE.large / 2, L = BOITE.long / 2, p = BOITE.paroi, f = BOITE.fond, h = BOITE.haut, r = largeurRangee(), e = BOUT.retrait;
  const g = S.group(
    planche(S, -W, W, 0, f, -L, L, bois('woodPlaned', t)),
    planche(S, -W, -W + p, f, h, -L, L, bois('woodLight', t)),
    planche(S, W - p, W, f, h, -L, L, bois('woodLight', t)),
    S.at(S.group(bout(S, bois('wood', t))), [0, 0, (L - e) * MM]),
    S.at(S.group(bout(S, bois('wood', t))), [0, 0, (-L + e) * MM], [0, Math.PI, 0]),
  );
  // Fond des demi-lunes : elles sont borgnes (le bois du bout, plus sombre, se voit au fond sur la photo).
  g.add(S.merged([1, -1].map((s) => pave(S, -W + p, W - p, f, h, s * (L - p - e) - 1.5, s * (L - p - e) + 1.5, 'woodDark')), 'woodDark'));
  for (let i = 1; i < BOITE.rangees; i++) {
    const x = -W + p + i * r + (i - 1) * BOITE.separation;
    g.add(planche(S, x, x + BOITE.separation, f, h - 4, -L + p + e, L - p - e, bois('woodLight', t)));
  }
  return g;
}

/**
 * Repère 7 : couvercle de contreplaqué, posé sur la boîte, un peu en retrait de ses bords (joint visible sur la photo).
 * voile : [avant, arrière, gauche-droite], coins relevés par l'humidité (mm) ; serré sous les boîtes du dessus, presque rien.
 */
function couvercle(S, t = 0, voile = [0, 0, 0]) {
  const W = BOITE.large / 2 - 2.5, L = BOITE.long / 2 - 9, h = BOITE.couvercle;
  const g = new THREE.BoxGeometry(2 * W * MM, h * MM, 2 * L * MM, 1, 1, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getZ(i) / (L * MM), u = Math.sign(p.getX(i)), k = Math.abs(v) ** 3;
    p.setY(i, p.getY(i) + (h / 2 + (v > 0 ? voile[0] : voile[1]) * k + voile[2] * u * v * k) * MM);
  }
  g.computeVertexNormals();
  return S.group(veines(new THREE.Mesh(g, bois('woodPlaned', t)), 2));
}

// ------------------------------------------------------------------ assemblage

export function P01(api) {
  const S = api.S;
  const BLEU = 'bleuRoi', PLATE = BLEU; // bleu au complet (précision du client)
  const vus = new Set();
  const put = (ref, obj, eclate, premier = true) => {
    // Plate-forme presque grise de boue séchée, arceaux moins sales (photo).
    if (ref < '6') salir(obj, { poussiere: 1, solY: ref < '3' ? -0.35 : 0, teintes: { bleuRoi: ref < '3' ? 0x5f7d9e : 0x44699b } });
    api.part(ref, obj, eclate, { noLabel: vus.has(ref) || !premier });
    if (premier) vus.add(ref);
  };
  const yBase = FOURCHE.haut, yTole = dessusTole(), W = largeurBase() / 2, D = BASE.profond / 2, c = TUBE.cote / 2;

  put('1', S.at(plateForme(S, PLATE), [0, yBase * MM, 0]), [0, 0, 0]);
  for (const z of passages()) put('2', S.at(passage(S, PLATE), [0, 0, z * MM]), [0, -0.25, 0]);
  // Deux arceaux par côté : un au bord avant, un au bord arrière de la plate-forme.
  const L = CADRE.large / 2;
  for (const s of [-1, 1]) {
    const x = s * (W - c) * MM;
    for (const b of [1, -1]) {
      const zc = b * (D - L), e = [s * 0.35, 0, b * 0.12];
      for (const z of [1, -1]) put('3', S.at(montant(S, BLEU), [x, yTole * MM, (zc + z * (L - c)) * MM]), [e[0], 0, e[2] + z * 0.06]);
      put('4', S.at(traverse(S, BLEU), [x, yTole * MM, zc * MM]), [e[0], 0.25, e[2]]);
      put('5', S.at(diagonale(S, BLEU), [x, yTole * MM, zc * MM]), e);
    }
  }

  const pas = BOITE.large + PILE.jeu, x0 = -largeurPile() / 2 + BOITE.large / 2, haut = hautBoite();
  for (let col = 0; col < PILE.colonnes; col++) {
    for (let et = 0; et < PILE.etages; et++) {
      // Empilage à la main : chaque boîte glisse de quelques millimètres (bouts non alignés sur la photo).
      const n = col * PILE.etages + et, dz = (alea(n) - 0.5) * 34, dx = (alea(n, 1) - 0.5) * 5, ton = Math.floor(alea(n, 2) * TONS.length);
      const libre = et === PILE.etages - 1 ? 7 : 1.6, voile = [libre * alea(n, 8), libre * alea(n, 9), (alea(n, 10) - 0.5) * libre * 0.4];
      const pos = [(x0 + col * pas + dx) * MM, (yTole + et * haut) * MM, (PILE.decalage[col] + dz) * MM];
      // Vue éclatée : la pile monte et s'étage ; le couvercle de chaque boîte se soulève et recule.
      const e = [0, 0.35 + et * 0.13, 0.25 + col * 0.05];
      const etiquette = col === PILE.colonnes - 1 && et === PILE.etages - 1;
      put('6', S.at(saleBois(boite(S, ton), n), pos, [0, (alea(n, 5) - 0.5) * 0.013, 0]), e, etiquette);
      put('7', S.at(saleBois(couvercle(S, Math.floor(alea(n, 3) * TONS.length), voile), n + 50), [pos[0] + (alea(n, 6) - 0.5) * 0.005, pos[1] + BOITE.haut * MM, pos[2] + (alea(n, 7) - 0.5) * 0.014], [0, (alea(n, 5) - 0.5) * 0.013, 0]), [e[0], e[1] + 0.07, e[2] - 0.45], etiquette);
    }
  }
  // Vue de la photo : du côté des bouts de boîtes, à gauche et au-dessus.
  return { view: { dir: [-0.75, 0.6, 1] } };
}

export default { P01 };
