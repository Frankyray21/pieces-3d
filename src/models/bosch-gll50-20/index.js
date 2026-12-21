// Niveau laser à lignes croisées autonivelant Bosch GLL50-20 (faisceau rouge).
//
// Sources : manuel du fabricant (GLL50-20 / GLL50-20G, 160992AC2T, 2025-02) et fiche du produit de boschtools.com, lus
// en texte seulement : les dessins et les photos n'ont pas pu être ouverts depuis l'atelier.
// Ce que le manuel dit et que le modèle suit : filetage de trépied 1/4-20 (1), sortie du faisceau (2), interrupteur
// On/Off à glissière (3), support pivotant aimanté (4) sur lequel l'appareil tourne pour dégager le point laser du bas,
// fente de fixation (5), aimants (6), loquet et couvercle des piles (11, 12), étiquette laser (14) ; boîtier en
// plastique entièrement surmoulé de caoutchouc qui protège chaque point d'impact ; ni touche de mode, ni clavier, ni
// voyant de niveau (hors de ±3,5°, ce sont les lignes qui clignotent) ; 0,35 kg ; 2 piles AA.
// Encombrement publié : environ 107 × 63 × 98 mm (détaillants) ; le manuel dit 104 × 64 × 100 mm.
// Reste SUPPOSÉ : le dessin exact des formes, les teintes et la place des organes (signalé dans la fiche).
//
// Pas de vue éclatée (demande du client) : toutes les pièces restent en place.
//
// Repère, en millimètres : X la largeur, Y vers le haut (Y = 0 sous les patins),
// Z vers l'avant (sortie des faisceaux). Modèle en mètres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { creaseNormals } from '../../viewer/shapes.js';

const MM = 0.001;
const RAD = Math.PI / 180;

// ------------------------------------------------------------------ cotes (mm)

export const HORS_TOUT = { long: 107, large: 63, haut: 98 }; // données publiées (4,2 × 2,5 × 3,9 po)
const PIED = 1.5; // patins sous le support (supposés)
const AVANT = HORS_TOUT.long / 2; // face avant à z = 53,5
const ARRIERE = -HORS_TOUT.long / 2;
/** Support pivotant en L : semelle sous l'appareil, dosseret aimanté derrière lui (formes supposées). */
const SUPPORT = { large: 46, semelle: { ep: 8.5, avant: 26 }, dos: { ep: 8, haut: 84 }, r: 9 };
const Y_BAS = PIED + SUPPORT.semelle.ep + 1.5; // dessous de l'appareil, posé sur le pivot
const Z_ARR = ARRIERE + SUPPORT.dos.ep + 3; // derrière de l'appareil : 3 mm de jeu devant le dosseret
export const CORPS = { large: 58, haut: HORS_TOUT.haut - Y_BAS, long: AVANT - Z_ARR, r: 12 };
const YC = Y_BAS + CORPS.haut / 2, ZC = (AVANT + Z_ARR) / 2; // centre de l'appareil
/** Surmoulage : un arceau par flanc, qui coiffe toutes les arêtes (épaisseur selon X, largeur de la bande). */
const ARCEAU = { ep: 17, bande: 13 };
const FENETRE = { large: 26, haut: 40, y: 72 };
const Y_FAISCEAU = 76; // axe des lignes
export const FAISCEAU = { portee: 0.15, angle: 120 }; // longueur montrée (m) et ouverture supposée (degrés)
export const PILE_AA = { d: 14.5, long: 50.5 }; // pile AA normalisée (IEC LR6)
export const FILETAGE = { d: 6.35, bague: 12 }; // 1/4-20 : Ø 1/4 po
const AIMANT = { d: 18, ep: 1.2, y: [24, 70] };

// ------------------------------------------------------------------ matériaux hors palette

const perso = new Map();
function teinte(nom, fabrique) {
  if (!perso.has(nom)) perso.set(nom, fabrique());
  return perso.get(nom);
}
const standard = (nom, params, finition) => teinte(nom, () => {
  const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.5, ...params });
  m.polygonOffset = true;
  m.polygonOffsetFactor = 1;
  m.polygonOffsetUnits = 1;
  m.name = nom;
  if (finition) withFinish(m, finition);
  return m;
});
// Bleu des outils Bosch Professional (teinte supposée, plastique moulé).
const bleu = () => standard('gll-bleu', { color: 0x0a5a86, roughness: 0.44 }, 'plastic');
// Verre de sortie : rouge sombre, presque opaque vu de biais.
const verre = () => teinte('gll-verre', () => {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x2c0709, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.9, clearcoat: 1, clearcoatRoughness: 0.03 });
  m.name = 'gll-verre';
  return m;
});
// Plan des faisceaux : rouge translucide, sans éclairage.
const rayon = () => teinte('gll-rayon', () => {
  const m = new THREE.MeshBasicMaterial({ color: 0xff2418, transparent: true, vertexColors: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
  m.name = 'gll-rayon';
  return m;
});

/** Étiquette d'avertissement laser dessinée sur un canevas (générique ; aucun texte du fabricant). */
function etiquette() {
  const w = 41, h = 17;
  let map = null;
  if (typeof document !== 'undefined') {
    map = teinte('img:gll-etiquette', () => {
      const c = document.createElement('canvas');
      c.width = 340; c.height = 140;
      const x = c.getContext('2d');
      x.fillStyle = '#f2c400'; x.fillRect(0, 0, 340, 140);
      x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(5, 5, 330, 130);
      // Triangle de danger laser (rayonnement et faisceau stylisés).
      x.beginPath(); x.moveTo(70, 22); x.lineTo(122, 116); x.lineTo(18, 116); x.closePath();
      x.lineWidth = 8; x.stroke();
      x.fillStyle = '#111';
      x.beginPath(); x.arc(70, 88, 9, 0, 7); x.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * Math.PI;
        x.fillRect(70 + Math.cos(a) * 15 - 2, 88 + Math.sin(a) * 15 - 2, 4, 4);
      }
      x.fillRect(70, 86, 46, 4);
      // Lignes de texte suggérées (classe 2, < 5 mW, 630-650 nm).
      x.font = 'bold 34px sans-serif';
      x.fillText('CLASS 2', 150, 58);
      x.font = '22px sans-serif';
      x.fillText('< 5 mW', 150, 90);
      x.fillText('630-650 nm', 150, 118);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
  }
  const m = standard(map ? 'gll-etiquette' : 'gll-etiquette-unie', map ? { map, roughness: 0.45 } : { color: 0xf2c400, roughness: 0.45 });
  const e = new THREE.Mesh(new THREE.PlaneGeometry(w * MM, h * MM), m);
  e.rotation.y = Math.PI / 2; // face vers +X
  e.position.set((CORPS.large / 2 + 0.25) * MM, (YC - 14) * MM, ZC * MM);
  return e;
}

// ------------------------------------------------------------------ pièces

const p = (x, y, z) => [x * MM, y * MM, z * MM];
/** Pavé moulé à grands congés lisses (cotes en mm). */
function moule(l, h, prof, r, matiere, [x, y, z]) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(l * MM, h * MM, prof * MM, 4, r * MM), mat(matiere));
  m.geometry.userData.edgeAngle = 180;
  m.position.set(x * MM, y * MM, z * MM);
  return m;
}
// Plastique et gomme gris anthracite (le noir commun, plus sombre, efface les congés).
const gris = () => standard('gll-gris', { color: 0x323437, roughness: 0.55 }, 'plastic');
const gomme = () => standard('gll-gomme', { color: 0x3c3e42, roughness: 0.7 }, 'plastic');

/** Repère 1 : corps en plastique bleu, visible entre les deux arceaux et dans leurs ouvertures. */
function corps(S) {
  const c = moule(CORPS.large, CORPS.haut - 3, CORPS.long - 3, CORPS.r - 2, bleu(), [0, YC, ZC]);
  const g = S.group(c);
  // Joint des deux coques, au milieu, en creux : filet sombre à fleur sur le dessus et l'arrière.
  g.add(S.box(0.5 * MM, 0.5 * MM, (CORPS.long - 30) * MM, gris(), { pos: p(0, YC + CORPS.haut / 2 - 1.55, ZC) }));
  // Pivot, entre l'appareil et la semelle.
  g.add(S.cyl(15 * MM, 3.2 * MM, gris(), { pos: p(0, Y_BAS - 0.6, ZC - 10), seg: 40 }));
  return g;
}

/** Contour à coins ronds, centré, dans le plan de l'esquisse (mm). */
function rondi(l, h, r, Classe = THREE.Shape) {
  const a = l / 2 - r, b = h / 2 - r, f = new Classe();
  f.absarc(a, b, r, 0, Math.PI / 2).absarc(-a, b, r, Math.PI / 2, Math.PI).absarc(-a, -b, r, Math.PI, 1.5 * Math.PI).absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI);
  f.closePath();
  return f;
}

/** Extrusion aux bords bien arrondis (b mm), de z = 0 à ep ; mm → m. */
function tire(forme, ep, b, matiere, seg = 10) {
  const geo = new THREE.ExtrudeGeometry(forme, { depth: ep - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: seg });
  geo.translate(0, 0, b).scale(MM, MM, MM);
  const m = new THREE.Mesh(creaseNormals(geo, 0.7), matiere);
  m.geometry.userData.edgeAngle = 80;
  return m;
}

/** Repère 2 : arceau de caoutchouc d'un flanc : coiffe les arêtes du haut, du bas, de l'avant et de l'arrière. */
function surmoulage(S, cote) {
  const { ep, bande } = ARCEAU, g = S.group();
  const f = rondi(CORPS.long, CORPS.haut, CORPS.r);
  f.holes.push(rondi(CORPS.long - 2 * bande, CORPS.haut - 2 * bande, 7, THREE.Path));
  const arceau = tire(f, ep, 2.6, gomme(), 12);
  arceau.rotation.y = (cote * Math.PI) / 2; // z de l'esquisse vers l'extérieur du flanc
  arceau.position.set(cote * (HORS_TOUT.large / 2 - ep) * MM, YC * MM, ZC * MM);
  g.add(arceau);
  // Bourrelets de prise en main, en travers de la bande du dessus et du devant.
  const x = cote * (HORS_TOUT.large / 2 - ep / 2 - 0.3), l = (ep - 6) * MM;
  for (let i = -2; i <= 2; i++) g.add(S.box(l, 1.4 * MM, 2.6 * MM, gomme(), { r: 0.6 * MM, pos: p(x, YC + CORPS.haut / 2 + 0.1, ZC - 6 + i * 6) }));
  return g;
}

/** Plaquette à coins ronds et bord adouci, posée sur un flanc (h × long, épaisseur e vers l'extérieur). */
function plaquette(h, long, r, e, matiere, cote, [x, y, z]) {
  const a = long / 2 - r, b = h / 2 - r, f = new THREE.Shape();
  f.absarc(a, b, r, 0, Math.PI / 2).absarc(-a, b, r, Math.PI / 2, Math.PI).absarc(-a, -b, r, Math.PI, 1.5 * Math.PI).absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI);
  const geo = new THREE.ExtrudeGeometry(f, { depth: e - 0.7, bevelEnabled: true, bevelSize: 0.7, bevelThickness: 0.7, bevelOffset: -0.7, bevelSegments: 3, curveSegments: 8 });
  const m = new THREE.Mesh(creaseNormals(geo.scale(MM, MM, MM), 0.6), matiere);
  m.rotation.y = (cote * Math.PI) / 2;
  m.position.set(x * MM, y * MM, z * MM);
  return m;
}

/** Repère 3 : support pivotant aimanté, en L : semelle et dosseret d'une pièce, fente de fixation dans le dosseret. */
function support(S) {
  const U = SUPPORT, g = S.group(), long = U.semelle.avant - ARRIERE;
  const semelle = tire(rondi(U.large, long, U.r), U.semelle.ep, 1.6, gris());
  semelle.rotation.x = -Math.PI / 2;
  semelle.position.set(0, PIED * MM, ((U.semelle.avant + ARRIERE) / 2) * MM);
  const dos = rondi(U.large, U.dos.haut, U.r);
  dos.holes.push(FENTE(THREE.Path));
  const plaque = tire(dos, U.dos.ep, 1.6, gris());
  plaque.position.set(0, (PIED + U.dos.haut / 2) * MM, ARRIERE * MM);
  g.add(semelle, plaque);
  // Congé de raidissement au pied du dosseret.
  for (const s of [-1, 1]) {
    const n = new THREE.Shape([[0, 0], [2.6, 0], [0, 12]].map(([x, y]) => new THREE.Vector2(x, y)));
    const m = tire(n, 3, 0.4, gris(), 2);
    m.rotation.y = -Math.PI / 2;
    m.position.set((s * 17 + 1.5) * MM, (PIED + U.semelle.ep - 0.4) * MM, (ARRIERE + U.dos.ep - 0.3) * MM);
    g.add(m);
  }
  return g;
}
/** Fente de fixation (trou de serrure : tête de vis en bas, tige en haut), dans le plan du dosseret. */
function FENTE(Classe) {
  const f = new Classe(), y = 5;
  f.absarc(0, y - 4, 4.6, Math.PI * 0.67, Math.PI * 2.33).lineTo(2.3, y + 6).absarc(0, y + 6, 2.3, 0, Math.PI).closePath();
  return f;
}

/** Repère 4 : fenêtre de sortie des faisceaux, entre les deux arceaux : cadre noir et verre sombre. */
function fenetre(S) {
  const g = S.group(), F = FENETRE;
  const cadre = rondi(F.large + 5, F.haut + 5, 6);
  cadre.holes.push(rondi(F.large - 0.6, F.haut - 0.6, 4, THREE.Path));
  const c = tire(cadre, 3, 0.8, gris());
  c.position.set(0, F.y * MM, (AVANT - 3.4) * MM);
  const fond = tire(rondi(F.large, F.haut, 4), 1, 0.2, gris());
  fond.position.set(0, F.y * MM, (AVANT - 3.6) * MM);
  const v = tire(rondi(F.large, F.haut, 4), 1.2, 0.3, verre());
  v.position.set(0, F.y * MM, (AVANT - 2) * MM);
  g.add(c, fond, v);
  return g;
}

/** Repère 5 : modules laser (diode et lentille cylindrique) des lignes horizontale et verticale, derrière le verre. */
function module(S, y) {
  return S.group(
    S.cyl(4.4 * MM, 8 * MM, 'darkSteel', { axis: 'z', pos: p(0, y, AVANT - 6.9) }),
    S.cyl(3 * MM, 0.5 * MM, 'glass', { axis: 'z', pos: p(0, y, AVANT - 2.6) }),
  );
}

/** Repère 6 : interrupteur On/Off à glissière (Off : pendule bloqué), sur le flanc droit (+X). */
function interrupteur(S) {
  const x = CORPS.large / 2, y = YC + 14, g = S.group();
  const piste = plaquette(12, 38, 4, 1.4, gris(), 1, [x - 0.7, y, ZC]);
  g.add(piste, S.box(3.6 * MM, 9 * MM, 14 * MM, bleu(), { r: 1.4 * MM, pos: p(x + 1.4, y, ZC + 9) })); // curseur à l'avant : On
  for (let k = -1; k <= 1; k++) g.add(S.box(1 * MM, 6.4 * MM, 1 * MM, bleu(), { r: 0.4 * MM, pos: p(x + 3.3, y, ZC + 9 + 3 * k) }));
  return g;
}

/** Repère 7 : fente de fixation du dosseret : son fond, vu de derrière. */
function fente() {
  const m = tire(FENTE(THREE.Shape), 0.8, 0.1, gomme());
  m.position.set(0, (PIED + SUPPORT.dos.haut / 2) * MM, (ARRIERE + SUPPORT.dos.ep - 1.4) * MM);
  return new THREE.Group().add(m);
}

/** Repère 8 : loquet du couvercle des piles. */
function loquet(S) {
  const x = -CORPS.large / 2;
  return S.group(
    S.box(2.2 * MM, 5 * MM, 15 * MM, gris(), { r: 0.9 * MM, pos: p(x - 0.7, YC + 22, ZC) }),
    ...[-1, 0, 1].map((k) => S.box(0.7 * MM, 0.8 * MM, 11 * MM, gris(), { r: 0.3 * MM, pos: p(x - 1.9, YC + 22 + 1.4 * k, ZC) })),
  );
}

/** Repère 9 : couvercle du logement des piles, sur le flanc gauche (−X), avec son joint en creux. */
function couvercle(S) {
  const x = -CORPS.large / 2, h = CORPS.haut - 2 * ARCEAU.bande - 6, l = CORPS.long - 2 * ARCEAU.bande - 6;
  const g = S.group(
    plaquette(h + 1.4, l + 1.4, 6.5, 0.9, gris(), -1, [x + 0.5, YC, ZC]),
    plaquette(h, l, 6, 1.7, bleu(), -1, [x + 0.5, YC, ZC]),
  );
  for (let k = 0; k < 4; k++) g.add(S.box(0.8 * MM, 1.4 * MM, 34 * MM, bleu(), { r: 0.35 * MM, pos: p(x - 1.2, YC - 20 + k * 4, ZC) }));
  return g;
}

/** Repère 10 : pile AA, couchée derrière son couvercle (cachée ; visible en coupe). */
function pile(S, y) {
  const { d, long } = PILE_AA, x = -CORPS.large / 2 + 4 + d / 2, g = S.group();
  g.add(S.cyl((d / 2) * MM, (long - 1.5) * MM, 'red', { axis: 'z', pos: p(x, y, ZC - 0.75) }));
  g.add(S.cyl(2.7 * MM, 1.5 * MM, 'zinc', { axis: 'z', pos: p(x, y, ZC + long / 2 - 0.75) })); // borne +
  return g;
}

/** Repère 11 : écrou fileté 1/4-20 dans la semelle, pour trépied. */
function filetage(S) {
  const { d, bague } = FILETAGE;
  return S.lathe([[d / 2, 0], [bague / 2, 0], [bague / 2, 6], [d / 2, 6]].map(([r, y]) => [r * MM, y * MM]), 'brass', { seg: 28, pos: p(0, PIED - 0.3, ZC - 10) });
}

/** Repère 12 : aimant du support, encastré dans le dosseret. */
function aimant(S, y) {
  return S.cyl((AIMANT.d / 2) * MM, AIMANT.ep * MM, 'darkSteel', { axis: 'z', pos: p(0, y, ARRIERE - AIMANT.ep / 2 + 0.8), seg: 32 });
}

/** Repère 13 : patin en caoutchouc sous la semelle. */
function patin(S, x, z) {
  return S.cyl(4 * MM, (PIED + 0.2) * MM, 'rubber', { pos: p(x, PIED / 2 + 0.1, z) });
}

/** Repère 15 : plans des deux faisceaux laser (ligne horizontale, ligne verticale), sortant de la fenêtre. */
function faisceaux(S) {
  const R = FAISCEAU.portee, a = FAISCEAU.angle * RAD;
  const plan = (rot, debut, ouverture) => {
    // Éventail dont l'éclat faiblit en s'éloignant de la fenêtre (transparence par sommet).
    const geo = new THREE.RingGeometry(0.0008, R, 48, 10, debut, ouverture);
    const pos = geo.attributes.position, c = new Float32Array(pos.count * 4).fill(1);
    for (let i = 0; i < pos.count; i++) { // presque rien contre la fenêtre (le boîtier reste lisible), plus net à 4 cm, puis fondu
      const t = Math.hypot(pos.getX(i), pos.getY(i)) / R;
      c[i * 4 + 3] = Math.min(1, 0.12 + t * 3.2) * Math.max(0, 1 - t) ** 0.9;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 4));
    const m = new THREE.Mesh(geo, rayon());
    m.userData.noEdges = true;
    m.rotation.copy(rot);
    return m;
  };
  // Cercle de three.js dans le plan XY, angle compté depuis +X ; on le tourne pour que l'axe de l'éventail soit +Z.
  // Ligne horizontale : éventail centré sur −Y du plan, donc +Z après la rotation autour de X.
  const h = plan(new THREE.Euler(-Math.PI / 2, 0, 0), -Math.PI / 2 - a / 2, a);
  // Ligne verticale : centrée sur −X du plan, donc +Z après la rotation autour de Y ; θ < π monte.
  // Le bas de l'éventail s'arrête au sol (rayon de longueur R qui touche Y = 0).
  const bas = Math.asin(Math.min(1, (Y_FAISCEAU * MM) / R));
  const v = plan(new THREE.Euler(0, Math.PI / 2, 0), Math.PI - a / 2, a / 2 + Math.min(bas, a / 2));
  const g = S.group(h, v);
  g.position.set(0, Y_FAISCEAU * MM, (AVANT + 0.2) * MM);
  return g;
}

// ------------------------------------------------------------------ assemblage

export function P01(api) {
  const S = api.S;
  const seen = new Set();
  const SUR_PLACE = [0, 0, 0]; // pas d'éclatement (demande du client)
  const put = (ref, obj) => {
    api.part(ref, obj, SUR_PLACE, { noLabel: seen.has(ref) });
    seen.add(ref);
  };

  put('1', corps(S));
  put('2', surmoulage(S, 1));
  put('2', surmoulage(S, -1));
  put('3', support(S));
  put('4', fenetre(S));
  put('5', module(S, Y_FAISCEAU));
  put('5', module(S, Y_FAISCEAU - 13));
  put('6', interrupteur(S));
  put('7', fente());
  put('8', loquet(S));
  put('9', couvercle(S));
  put('10', pile(S, YC - 9));
  put('10', pile(S, YC + 9));
  put('11', filetage(S));
  AIMANT.y.forEach((y) => put('12', aimant(S, y)));
  for (const x of [-17, 17]) for (const z of [-44, 18]) put('13', patin(S, x, z));
  put('14', etiquette());
  put('15', faisceaux(S));

  // Vue de trois quarts avant ; coupe proposée dans le plan médian (support, pivot et filetage).
  // Cadrage sur l'appareil et le départ des faisceaux, qui débordent de l'image.
  const { long, large, haut } = HORS_TOUT;
  return {
    view: {
      dir: [0.9, 0.6, 1], section: { axis: 'x', pos: 0.5 },
      cadre: { min: p(-large / 2 - 20, 0, -long / 2), max: p(large / 2 + 20, haut + 8, long / 2 + 45) },
    },
  };
}

export default { P01 };
