// Manipulateur de tiges Sandvik DA201 (« Pipe tube »), s/n 10577 : manuel de pièces « Parts Manual 10577 »
// (Sandvik, 2018-03-14, 137 pages). Porteur sur chenilles PT50 avec moteur Deutz TD 2011 L04i, cassette de
// tiges amovible, colonne télescopique (« boom », vérin de 2,50 × 60 po), grue télescopique Hiab sur couronne
// d'orientation SE9B et pince à tiges (rotateur 360°, deux actionneurs 180°, mâchoire à vérin).
//
// Seul le texte du manuel a été reçu (listes de pièces, sans les dessins) : la disposition et les
// proportions sont relevées sur les photos de l'unité MRI 1078 (côtés, avant, arrière, pupitre, panneau
// électrique), à l'échelle des chenilles ; les pièces cachées sont estimées. Cotes tirées des
// désignations du manuel et reprises telles quelles :
// vérin de flèche 2,50 po × tige 1,50 po × course 60 po, vérin de mâchoire 1,75 po × course 2,5 po,
// axes Ø 1,00 × 2,63 / 4,13 / 5,47 po et Ø 1,25 × 5,47 po, coffre de 18 × 18 × 24 po, garnitures de
// tiges de 3,5 et 5 po, réservoir hydraulique de 8 gal, 35 patins et 6 galets par chenille.
//
// Repère (mètres) : X vers l'avant (côté colonne et grue), Y vers le haut, 0 au sol ; Z en travers,
// +Z à droite quand on regarde vers l'avant. Machine en position de transport : colonne baissée,
// grue repliée vers l'arrière au-dessus de la cassette. La « flèche » du manuel est la colonne verticale
// de l'avant (patins d'usure, vérin de 60 po) qui lève la grue.

import * as THREE from 'three';
import { pieces as piecesITH } from '../train-forage-ith/index.js';
import { withFinish } from '../../viewer/materials.js';
import { autocollantsFlancGauche, etiquetteExtincteur, etiquetteDistributeur, etiquettesBatterie, grilleMRI, grillePerforee, grilleVentilateur, marqueHiab, plastronLeviers, tableauChargeHiab } from './marquage.js';

const IN = 0.0254;
const OR = 'red', ROUGE = 'red', VERT = 'vertMenthe', NOIR = 'black', ACIER = 'steel', SOMBRE = 'darkSteel', VIS = 'zinc', CAOUT = 'rubber';
const JAUNE = OR; // peinture de la machine : rouge Machines Roger (demande du client, photos sous terre)
const BRAS = 'charcoal', BLEU = 'umBlue'; // grue Hiab : bras gris foncé, vérins bleus

/** Matières propres à cette machine (clones locaux, les matières communes ne changent pas). */
const local = (nom, fin, p, regl) => { const m = withFinish(new THREE.MeshStandardMaterial(p), fin, regl); m.name = nom; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; return m; };
// Train de chenilles : fonte grise couverte de boue de roc séchée (photos de côté) ; patins en quatre états.
const FONTE = local('fonteBoue', 'cast', { color: 0x84858a, metalness: 0.3, roughness: 0.8 });
const PATINS = [0x626262, 0x545454, 0x706f6b, 0x4a4b4c].map((color, i) => local(`patinBoue${i}`, 'cast', { color, metalness: 0.35, roughness: 0.78 }));
const BOUE = local('boueSeche', 'cast', { color: 0x88857d, metalness: 0, roughness: 0.97 }, { fine: 0.3, wave: 0.06 });
// Dessous du porteur et bac de la plateforme : peints en noir, ternis (photos de côté et arrière).
const CHASSIS = local('noirChassis', 'paintSatin', { color: 0x3a3b3c, metalness: 0.1, roughness: 0.68 });
// Gaines spirales et boyaux : caoutchouc grisé par la poussière, pas tous du même ton (photo du côté gauche).
const GAINE = local('spiralenoire-da201', 'rubber', { color: 0x3b3a37, metalness: 0, roughness: 0.8 });
const BOYAUX = [0x2b2b2b, 0x45433e, 0x353431].map((color, i) => local(`hose-da201-${i}`, 'rubber', { color, metalness: 0, roughness: 0.78 }));
const AGENT = local('bouteilleAgent', 'paintSatin', { color: 0xa39a66, metalness: 0.1, roughness: 0.55 });

/** Hasard répétable (même modèle à chaque chargement). */
const hasard = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ disposition (relevée sur les photos de l'unité MRI 1078)

/** Chenilles : axe du barbotin (arrière) et de la roue folle (avant), voie, largeur des patins. */
const CHEN = { xB: -0.5, xF: 0.9, y: 0.27, r: 0.27, z: 0.45, larg: 0.28, patins: 35, galets: 6 };
/** Châssis : plateau au-dessus des chenilles ; baie de la cassette (caisson ouvert) entre le module arrière et l'avant. */
const CH = { x0: -1.4, x1: 1.5, y0: 0.57, y1: 0.66, z: 0.62 };
const BAIE = { x0: -0.12, x1: 1.45, y1: 1.25, montants: [-0.1, 0.27, 0.72, 1.17, 1.43] };
/** Module arrière (structure de commande) : compartiment moteur, plateforme de l'opérateur à l'arrière gauche. */
const CF = { x0: -1.4, x1: -0.15, y0: CH.y1, y1: 1.39, z: 0.62 };
const PLAT = { x0: -1.4, x1: -0.95, z0: -0.62, z1: 0.02, y: 0.38 };
/** Cassette de tiges (amovible), posée dans la baie. */
// Cassette : assez longue pour les tiges de 5 pi (1,6 m avec le filet mâle), à gauche de la colonne et de son vérin ;
// les tiges passent par l'ouverture du mur avant (photo sous terre : tige qui dépasse à l'avant, à gauche).
// Deux bancs de berceaux, de part et d'autre du passage de la colonne : la baie est pleine de tiges (photo du client).
const CAS = { x0: -0.11, x1: 1.44, y0: CH.y1, y1: 1.0, z0: -0.6, z1: 0.6, bancs: [[-0.6, -0.19], [0.19, 0.6]] };
/** Flèche : colonne verticale télescopique à l'avant de la baie, vérin de 60 po à côté. */
const FL = { x: 1.31, z: 0, cote: 0.14, y0: 0.3, y1: 1.47, supports: [0.86, 1.2] };
/** Grue : axe d'orientation au sommet de la colonne, bras vers l'arrière au-dessus de la cassette. */
const GR = { x: FL.x, z: FL.z, yBase: FL.y1, bout: [0.05, 0] };
/** Pince : hauteur du haut du rotateur. */
const PI_ = { y: 1.6 };
/** Support du pupitre de télécommande, dans la baie, côté droit. */
const PUP = { x: 0.95, z: 0.3 };

// ------------------------------------------------------------------ outils

/** Boîte d'un coin à l'autre. */
function bx(S, x0, x1, y0, y1, z0, z1, mat, r = 0.004) {
  return S.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), mat, { r, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
}
/** Place un objet. */
const at = (S, o, pos, rot) => S.at(o, pos, rot);
/** n positions réparties de a à b. */
const reparti = (a, b, n) => Array.from({ length: n }, (_, i) => (n === 1 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1)));
/** Boulon à tête hexagonale, tête à pos, tige le long de -axis. */
const boulon = (S, d, len, pos, axis = 'y', mat = VIS) => S.bolt(d * IN, len * IN, mat, { axis, pos });
const ecrou = (S, d, pos, axis = 'y', mat = VIS) => S.nut(d * 1.5 * IN, d * 0.85 * IN, mat, { axis, pos });
const rondelle = (S, d, pos, axis = 'y', mat = VIS) => S.washer(d * 1.05 * IN, d * 0.53 * IN, Math.max(d * 0.12, 0.06) * IN, mat, { axis, pos });
/** Tube rond d'un point à un autre. */
const barre = (S, a, b, r, mat) => S.rod(a, b, r, mat);

/** Ligne brisée aux coins arrondis (tube cintré) : rayon r à chaque coin. */
function arrondi(pts, r) {
  const V = pts.map((p) => new THREE.Vector3(...p)), out = [V[0]];
  for (let i = 1; i < V.length - 1; i++) {
    const a = V[i - 1].clone().sub(V[i]), b = V[i + 1].clone().sub(V[i]), k = Math.min(r, a.length() * 0.45, b.length() * 0.45);
    const A = V[i].clone().addScaledVector(a.normalize(), k), B = V[i].clone().addScaledVector(b.normalize(), k);
    for (let j = 0; j <= 6; j++) { const t = j / 6; out.push(A.clone().multiplyScalar((1 - t) ** 2).addScaledVector(V[i], 2 * t * (1 - t)).addScaledVector(B, t * t)); }
  }
  out.push(V[V.length - 1]);
  return out.map((v) => v.toArray());
}

/** Fabrique de pièces : api.part avec éclaté par défaut. */
function poseur(api) {
  return (ref, obj, e = [0, 0, 0], o) => api.part(ref, obj, e, o);
}

// ------------------------------------------------------------------ chenilles (P03)

/** Points du trajet des patins (stade) : n positions, angle de la tangente. */
function trajetChenille(n, rr) {
  const L = CHEN.xF - CHEN.xB;
  const per = 2 * L + 2 * Math.PI * rr;
  const out = [];
  for (let i = 0; i < n; i++) {
    let s = (i / n) * per;
    if (s < L) { out.push({ x: CHEN.xB + s, y: CHEN.y - rr, a: 0, b: -1 }); continue; } // dessous, vers l'avant
    s -= L;
    if (s < Math.PI * rr) { const t = -Math.PI / 2 + s / rr; out.push({ x: CHEN.xF + Math.cos(t) * rr, y: CHEN.y + Math.sin(t) * rr, a: t + Math.PI / 2, b: 0 }); continue; }
    s -= Math.PI * rr;
    if (s < L) { out.push({ x: CHEN.xF - s, y: CHEN.y + rr, a: Math.PI, b: 1 }); continue; }
    s -= L;
    const t = Math.PI / 2 + s / rr;
    out.push({ x: CHEN.xB + Math.cos(t) * rr, y: CHEN.y + Math.sin(t) * rr, a: t + Math.PI / 2, b: 0 });
  }
  return out;
}

/**
 * Chenilles, un jeu (CP004810). Les quantités de la liste sont celles d'une chenille, sauf les
 * cadres (droit et gauche) et le guide (un par côté) : les deux chenilles sont en 3D.
 */
export function P03(api) {
  const { S } = api;
  const put = poseur(api);
  for (const s of [-1, 1]) {
    const z = s * CHEN.z;
    const e = (k) => [0, 0, s * k];
    // Cadre de chenille (photo de côté) : longeron bas à bout incliné derrière le barbotin, demi-cylindre du tendeur
    // au-dessus, fourche de la roue folle ; le barbotin reste dégagé, porté par le réducteur du côté intérieur.
    const xa = CHEN.xB + 0.25, xb = CHEN.xF - 0.16;
    const longeron = S.extrude([[xa, 0.125], [xb, 0.125], [xb, 0.29], [xa + 0.09, 0.29], [xa, 0.16]], 0.14, FONTE, { center: false, bevel: 0.004 });
    longeron.position.z = z - 0.07;
    const cadre = S.group(longeron,
      S.cyl(0.098, 0.6, FONTE, { axis: 'x', seg: 40, pos: [0.2, 0.3, z] }),
      ...[-0.075, 0.475].map((x) => S.ring(0.103, 0.06, 0.012, FONTE, { axis: 'x', seg: 40, pos: [x, 0.3, z] })),
      bx(S, xb - 0.02, CHEN.xF - 0.03, 0.2, 0.27, z + 0.062, z + 0.085, FONTE, 0.006), bx(S, xb - 0.02, CHEN.xF - 0.03, 0.2, 0.27, z - 0.085, z - 0.062, FONTE, 0.006),
      bx(S, CHEN.xF - 0.07, CHEN.xF + 0.06, 0.205, 0.32, z + 0.066, z + 0.088, FONTE, 0.006), bx(S, CHEN.xF - 0.07, CHEN.xF + 0.06, 0.205, 0.32, z - 0.088, z - 0.066, FONTE, 0.006),
      bx(S, CHEN.xB - 0.05, xa + 0.12, 0.16, 0.26, z - s * 0.068, z - s * 0.05, FONTE, 0.004),
    );
    // Marchepied à dents de scie soudé sur le couvercle du tendeur (photo du flanc), cordon dessous.
    const dents = [[-0.17, 0], [0.17, 0], [0.185, 0.045]];
    for (let i = 0; i <= 14; i++) dents.push([0.165 - (i * 0.33) / 14, i % 2 ? 0.024 : 0.042]);
    dents.push([-0.185, 0.045]);
    const marche = S.extrude(dents, 0.01, FONTE);
    at(S, marche, [0.2, 0.345, z + s * 0.112], [s * 0.35, 0, 0]);
    const cordons = S.merged([S.weld([[0.03, 0.349, z + s * 0.088], [0.37, 0.349, z + s * 0.088]], 0.009, FONTE),
      S.weld([[-0.1, 0.292, z + s * 0.076], [0.5, 0.292, z + s * 0.076]], 0.008, FONTE)], FONTE);
    // Boue séchée tassée sur le longeron, devant et derrière le couvercle, et mottes sur le dessus (photos de côté).
    const mottes = [];
    for (let i = 0; i < 26; i++) {
      const h = (k) => hasard(i * 7 + k + (s > 0 ? 0 : 400));
      const bout = i % 2 ? -0.17 - 0.09 * h(1) : 0.53 + 0.09 * h(1);
      const surCouvercle = i > 19, a = (h(4) - 0.5) * 1.2;
      const rr = surCouvercle ? 0.006 + 0.008 * h(2) : 0.016 + 0.026 * h(2);
      const q = new THREE.IcosahedronGeometry(rr, 1), P = q.attributes.position;
      for (let v = 0; v < P.count; v++) { const k = 0.75 + 0.5 * hasard(Math.round(P.getX(v) * 4e4) + Math.round(P.getY(v) * 9e4) + Math.round(P.getZ(v) * 2e4) + i); P.setXYZ(v, P.getX(v) * k * 1.3, P.getY(v) * k * 0.75, P.getZ(v) * k); }
      q.computeVertexNormals();
      const m = new THREE.Mesh(q, BOUE);
      m.position.set(surCouvercle ? 0.2 + (h(3) - 0.5) * 0.5 : bout, surCouvercle ? 0.3 + 0.098 * Math.cos(a) : 0.29 + rr * 0.4, surCouvercle ? z + 0.098 * Math.sin(a) : z + (h(3) - 0.5) * 0.11);
      m.updateMatrix(); mottes.push(m);
    }
    cadre.add(marche, cordons, S.merged(mottes, BOUE));
    put(s > 0 ? '1' : '2', cadre, e(0.15));
    // Guide de chenille sous le cadre, un par côté ; boulons de fixation (5 par guide), un boulon et écrou d'un seul côté.
    put('3', bx(S, CHEN.xB + 0.3, CHEN.xF - 0.3, 0.1, 0.125, z - 0.02, z + 0.02, PATINS[1], 0.003), [0, -0.12, s * 0.15]);
    for (const x of reparti(CHEN.xB + 0.35, CHEN.xF - 0.35, 5)) {
      put('4', boulon(S, 0.5, 1.5, [x, 0.148, z + s * 0.076], s > 0 ? 'z' : '-z'), [0, -0.12, s * 0.25]);
      put('5', rondelle(S, 0.5, [x, 0.148, z + s * 0.075], 'z'), [0, -0.12, s * 0.22]);
    }
    if (s > 0) {
      put('6', boulon(S, 0.625, 3, [CHEN.xF - 0.22, 0.2, z + 0.076], 'z'), [0, 0, 0.25]);
      put('7', ecrou(S, 0.625, [CHEN.xF - 0.22, 0.2, z - 0.078], 'z'), [0, 0, -0.25]);
    }
    // Couvercle d'accès au tendeur et ses deux vis.
    put('8', bx(S, CHEN.xF - 0.42, CHEN.xF - 0.26, 0.165, 0.24, z + s * 0.073, z + s * 0.079, NOIR, 0.003), e(0.2));
    for (const x of [CHEN.xF - 0.4, CHEN.xF - 0.28]) put('9', boulon(S, 0.375, 0.75, [x, 0.2, z + s * 0.08], s > 0 ? 'z' : '-z'), e(0.25));
    // Réducteur et moteur hydraulique au barbotin (côté intérieur), 20 vis et rondelles.
    const zi = z - s * 0.09;
    put('10', S.group(
      S.cyl(0.11, 0.1, PATINS[1], { axis: 'z', pos: [CHEN.xB, CHEN.y, zi - s * 0.05] }),
      S.cyl(0.075, 0.12, PATINS[1], { axis: 'z', pos: [CHEN.xB, CHEN.y, zi - s * 0.16] }),
      S.cyl(0.05, 0.08, NOIR, { axis: 'z', pos: [CHEN.xB, CHEN.y, zi - s * 0.26] }),
    ), e(-0.3));
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      put('11', boulon(S, 0.375, 1, [CHEN.xB + Math.cos(a) * 0.095, CHEN.y + Math.sin(a) * 0.095, zi - s * 0.1], s > 0 ? '-z' : 'z'), e(-0.4));
      put('12', rondelle(S, 0.375, [CHEN.xB + Math.cos(a) * 0.095, CHEN.y + Math.sin(a) * 0.095, zi - s * 0.1], 'z'), e(-0.36));
    }
    // Barbotin et ses 18 vis.
    // Les dents prennent les axes de la chaîne ; couronne de vis et moyeu du réducteur bien visibles (photo).
    put('13', S.group(S.gear(0.188, 0.222, 14, 0.045, PATINS[1], { axis: 'z', pos: [CHEN.xB, CHEN.y, z] }),
      S.cyl(0.1, 0.03, FONTE, { axis: 'z', seg: 40, pos: [CHEN.xB, CHEN.y, z + s * 0.037] }),
      S.cyl(0.075, 0.03, FONTE, { axis: 'z', seg: 32, pos: [CHEN.xB, CHEN.y, z + s * 0.062] }),
      S.boltCircle(10, 0.06, 0.3 * IN, 0.5 * IN, PATINS[1], { axis: s > 0 ? 'z' : '-z', washer: false, pos: [CHEN.xB, CHEN.y, z + s * 0.077] })), e(0.45));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const p = [CHEN.xB + Math.cos(a) * 0.13, CHEN.y + Math.sin(a) * 0.13, z + s * 0.0245];
      put('14', boulon(S, 0.5, 1, p, s > 0 ? 'z' : '-z'), e(0.55));
      put('15', rondelle(S, 0.5, p, 'z'), e(0.5));
    }
    // Maillons (chaîne) : deux files de maillons forgés, décalés un sur deux, tenus par les axes, sous les patins.
    const mo = [], pas = trajetChenille(CHEN.patins, CHEN.r - 0.01);
    for (const p of trajetChenille(CHEN.patins, CHEN.r - 0.044)) {
      for (const dz of [-0.055, 0.055]) {
        mo.push(at(S, S.group(S.box(0.082, 0.046, 0.016, PATINS[1], { pos: [-0.03, 0, dz] }), S.box(0.082, 0.046, 0.016, PATINS[1], { pos: [0.03, 0, dz * 0.8] })), [p.x, p.y, z], [0, 0, p.a]));
      }
      mo.push(at(S, S.group(S.cyl(0.013, 0.15, PATINS[1], { axis: 'z', seg: 10, pos: [0.06, 0, 0] })), [p.x, p.y, z], [0, 0, p.a]));
    }
    put('16', S.group(S.merged(mo, PATINS[1])), e(0.6));
    // 35 patins jointifs à crampon et rebord recourbé (photo), huit boulons par patin (réunis en un objet par patin).
    const profil = [[-0.063, 0.004], [-0.063, -0.006], [-0.03, -0.006], [-0.022, -0.03], [-0.008, -0.03], [0, -0.006], [0.05, -0.006], [0.06, -0.014], [0.066, -0.01], [0.058, 0.004]];
    let np = 0;
    for (const p of pas) {
      const mp = PATINS[Math.floor(hasard(np + (s > 0 ? 0 : 57)) * 4)]; np++;
      const g = S.group(S.extrude(profil, CHEN.larg, mp));
      at(S, g, [p.x, p.y, z], [0, 0, p.a]);
      put('17', g, [0, 0, s * 0.8]);
      const pts = [];
      for (const dx of [0.012, 0.038]) for (const dz of [-0.1, -0.07, 0.07, 0.1]) pts.push([dx, -0.009, dz]);
      const tetes = S.group(S.merged(pts.map((q) => S.box(0.017, 0.008, 0.017, PATINS[1], { pos: q })), PATINS[1]));
      at(S, tetes, [p.x, p.y, z], [0, 0, p.a]);
      put('18', tetes, [0, 0, s * 0.9]);
    }
    // Patin de raccord (maître-patin) : épaisseur de plus au bas de la chenille.
    put('19', bx(S, -0.06, 0.06, 0.012, 0.03, z - CHEN.larg / 2, z + CHEN.larg / 2, PATINS[1], 0.002), e(0.95));
    // Roue folle, vérin et tendeur.
    put('20', S.group(
      S.lathe([[0, -0.03], [0.05, -0.03], [0.06, -0.012], [0.165, -0.012], [0.175, -0.05], [0.2, -0.05], [0.2, -0.032], [0.213, -0.026], [0.213, 0.026], [0.2, 0.032], [0.2, 0.05], [0.175, 0.05], [0.165, 0.012], [0.06, 0.012], [0.05, 0.03], [0, 0.03]], PATINS[1], { axis: 'z', seg: 48, pos: [CHEN.xF, CHEN.y, z] }),
      S.cyl(0.032, 0.19, ACIER, { axis: 'z', pos: [CHEN.xF, CHEN.y, z] }),
    ), [0.25, 0, s * 0.45]);
    put('21', S.group(at(S, S.hydCylinder(0.26, 0.06, { material: PATINS[1], ext: 0.3 }), [CHEN.xF - 0.42, CHEN.y, z])), [0, 0.25, s * 0.2]);
    for (const dy of [-0.04, 0.04]) {
      put('22', boulon(S, 0.5, 1.25, [CHEN.xF - 0.45, CHEN.y + dy, z + s * 0.072], s > 0 ? 'z' : '-z'), [0, 0.25, s * 0.35]);
      put('23', rondelle(S, 0.5, [CHEN.xF - 0.45, CHEN.y + dy, z + s * 0.071], 'z'), [0, 0.25, s * 0.32]);
    }
    put('24', S.group(S.cyl(0.03, 0.14, ACIER, { axis: 'x', pos: [CHEN.xF - 0.1, CHEN.y, z] }), S.spring(0.04, 0.008, 0.12, 6, 'black', { axis: 'x', pos: [CHEN.xF - 0.2, CHEN.y, z] })), [0, 0.35, s * 0.2]);
    // Six galets de roulement et leurs quatre vis.
    for (const x of reparti(CHEN.xB + 0.28, CHEN.xF - 0.28, CHEN.galets)) {
      put('25', S.group(S.cyl(0.04, 0.16, PATINS[1], { axis: 'z', pos: [x, 0.11, z] }), S.cyl(0.052, 0.012, PATINS[1], { axis: 'z', pos: [x, 0.11, z - 0.036] }), S.cyl(0.052, 0.012, PATINS[1], { axis: 'z', pos: [x, 0.11, z + 0.036] })), [0, -0.25, s * 0.3]);
      for (const dx of [-0.035, 0.035]) for (const sz of [-1, 1]) {
        put('26', boulon(S, 0.5, 1.5, [x + dx * 1.5, 0.122, z + sz * 0.055], '-y'), [0, -0.1, s * 0.3]);
        put('27', rondelle(S, 0.5, [x + dx * 1.5, 0.123, z + sz * 0.055]), [0, -0.1, s * 0.28]);
      }
    }
  }
  return { view: { dir: [0.6, 0.45, 1] } };
}

// ------------------------------------------------------------------ châssis et accessoires (repères de P01)

/**
 * Châssis DA201 : longerons, traverses et plateau au-dessus des chenilles, puis la baie de la cassette,
 * caisson ouvert à flancs ajourés (photos de côté), entre le module arrière et l'avant.
 */
function chassis(S) {
  const g = S.group();
  // Dessous du porteur : longerons, traverses et chant du plateau peints en noir (photos de côté).
  // (le plateau s'arrête au mur avant de la plateforme de l'opérateur : son plancher en grille est plus bas, photo arrière)
  const xp = PLAT.x1 - 0.006, zp = PLAT.z1, N = CHASSIS;
  g.add(bx(S, xp, CH.x1, CH.y0, CH.y1, -CH.z, -CH.z + 0.1, N, 0.006), bx(S, CH.x0, CH.x1, CH.y0, CH.y1, CH.z - 0.1, CH.z, N, 0.006));
  for (const x of [-1.2, -0.5, 0.2, 0.9]) g.add(bx(S, x - 0.05, x + 0.05, CH.y0 + 0.01, CH.y1 - 0.01, x < xp ? zp : -CH.z + 0.1, CH.z - 0.1, N, 0.004));
  g.add(bx(S, xp, CH.x1, CH.y1 - 0.012, CH.y1, -CH.z - 0.012, CH.z + 0.012, N, 0.003), bx(S, CH.x0, xp, CH.y1 - 0.012, CH.y1, zp, CH.z + 0.012, N, 0.003));
  g.add(bx(S, CH.x0 - 0.012, CH.x0 + 0.012, CH.y0 + 0.055, CH.y1, zp, CH.z, N, 0.004), bx(S, CH.x1 - 0.012, CH.x1 + 0.012, CH.y0 - 0.05, CH.y1, -CH.z, CH.z, N, 0.004));
  // Joues noires derrière les chenilles, qui portent les stabilisateurs arrière, et coffre des batteries (photo de côté droit).
  const joue = [[-1.37, CH.y0], [-1.37, 0.3], [-1.34, 0.27], [-0.98, 0.2], [-0.9, 0.2], [-0.8, 0.44], [-0.8, CH.y0]];
  const j = S.extrude(joue, 0.012, N, { holes: [[-1.33, 0.31, 0.012]] });
  g.add(at(S, j, [0, 0, CH.z - 0.03]), bx(S, CH.x0, -1.02, 0.24, CH.y0, 0.05, CH.z - 0.04, N, 0.006));
  // Baie (photos de côté) : de chaque côté, une seule tôle découpée, longeron bas à deux passages de fourche et deux
  // montants évasés à la base ; aucune lisse entre les montants, les tiges se voient. Rebord plié en haut des montants.
  const { x0, x1, y1 } = BAIE, yb = CH.y1, yl = yb + 0.2;
  const arc = (cx, cy, r, a0, a1) => Array.from({ length: 5 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 4; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const Q = Math.PI / 2, R = 0.05;
  const flanc = [[x0 + 0.02, yb], [x1 - 0.02, yb], [x1 - 0.02, yb + 0.06], [x1, yb + 0.1], [x1, y1], [1.1, y1],
    [1.075, yl + 0.11], ...arc(1.018, yl + R, R, 0, -Q), ...arc(0.39, yl + R, R, -Q, -2 * Q), [0.315, yl + 0.13], [0.3, y1], [x0, y1], [x0, yb + 0.02]];
  const fourche = (x) => [[x - 0.085, yb + 0.05], [x + 0.085, yb + 0.05], [x + 0.085, yb + 0.085], [x + 0.07, yb + 0.1], [x - 0.07, yb + 0.1], [x - 0.085, yb + 0.085]];
  // Vides triangulaires entre chaque montant et le bout de la baie.
  const videAv = [[1.23, yl + 0.03], [1.38, yl + 0.03], [x1 - 0.04, yl + 0.08], [x1 - 0.04, y1 - 0.06], [1.25, y1 - 0.06]];
  const videAr = [[x0 + 0.045, yl + 0.03], [0.14, yl + 0.03], [0.165, y1 - 0.06], [x0 + 0.045, y1 - 0.06]];
  for (const s of [-1, 1]) {
    const f = S.extrude(flanc, 0.014, JAUNE, { holes: [fourche(0.5), fourche(0.9), videAv, videAr] });
    g.add(at(S, f, [0, 0, s * (CH.z - 0.012)]));
    // Rebords pliés vers l'intérieur : dessus des montants, chants des montants, longeron.
    const zi = s > 0 ? CH.z - 0.09 : -CH.z + 0.012, ze = s > 0 ? CH.z - 0.012 : -CH.z + 0.09;
    g.add(bx(S, 1.1, x1 + 0.02, y1 - 0.004, y1 + 0.006, s > 0 ? zi : -CH.z - 0.015, s > 0 ? CH.z + 0.015 : ze, JAUNE, 0.002), bx(S, x0 - 0.01, 0.3, y1 - 0.004, y1 + 0.006, s > 0 ? zi : -CH.z - 0.015, s > 0 ? CH.z + 0.015 : ze, JAUNE, 0.002));
    g.add(bx(S, 0.4, 1.01, yl - 0.008, yl, zi, ze, JAUNE, 0.002));
    // Platines d'acier des oreilles de levage, rivées en haut des montants (triangle à œil), une par montant.
    for (const x of [0.235, 1.165]) {
      const o = S.extrude([[-0.06, 0.05], [0.06, 0.05], [0.06, 0], [0.028, -0.06], [-0.028, -0.06], [-0.06, 0]], 0.012, FONTE, { holes: [[0, -0.022, 0.016]] });
      g.add(at(S, o, [x, y1 - 0.06, s * (CH.z + 0.002)]), S.boltSet([[x - 0.045, y1 - 0.025, s * (CH.z + 0.008)], [x + 0.045, y1 - 0.025, s * (CH.z + 0.008)]], 0.375 * IN, 0.4 * IN, VIS, { axis: s > 0 ? 'z' : '-z' }));
    }
    // Cordons de soudure : pied du flanc sur le plateau, montants sur le longeron.
    g.add(S.weld([[x0 + 0.04, yb + 0.004, s * (CH.z - 0.002)], [x1 - 0.04, yb + 0.004, s * (CH.z - 0.002)]], 0.01, JAUNE));
    // Étriers en U soudés sur le chant du plateau, dehors, devant chaque montant (photos de côté).
    for (const x of [0.2, 1.1]) {
      for (const dx of [-0.05, 0.05]) g.add(bx(S, x + dx - 0.007, x + dx + 0.007, yb, yb + 0.13, s > 0 ? CH.z + 0.003 : -CH.z - 0.055, s > 0 ? CH.z + 0.055 : -CH.z - 0.003, JAUNE, 0.002));
      g.add(bx(S, x - 0.05, x + 0.05, yb, yb + 0.125, s > 0 ? CH.z + 0.003 : -CH.z - 0.013, s > 0 ? CH.z + 0.013 : -CH.z - 0.003, JAUNE, 0.002), bx(S, x - 0.075, x + 0.075, yb - 0.004, yb + 0.006, s > 0 ? CH.z : -CH.z - 0.065, s > 0 ? CH.z + 0.065 : -CH.z, N, 0.002));
    }
  }
  g.add(bx(S, x0, x0 + 0.04, y1 - 0.08, y1, -CH.z + 0.02, CH.z - 0.02, JAUNE, 0.003));
  // Mur avant plein derrière la colonne (photo de face) : tôle sur toute la largeur, épaulements entaillés en haut.
  const xm = BAIE.montants[3];
  g.add(bx(S, xm - 0.006, xm + 0.006, 1.02, y1 - 0.08, -CH.z + 0.02, CH.z - 0.02, JAUNE, 0.002),
    bx(S, xm - 0.006, xm + 0.006, CH.y1, 1.02, -0.15, 0.15, JAUNE, 0.002)); // ouvertures des tiges, de chaque côté de la colonne
  for (const s of [-1, 1]) g.add(bx(S, xm - 0.006, xm + 0.006, y1 - 0.08, y1 + 0.04, s > 0 ? 0.2 : -CH.z + 0.02, s > 0 ? CH.z - 0.02 : -0.2, JAUNE, 0.002));
  // Oreilles d'arrimage aux quatre coins.
  for (const x of [CH.x0 + 0.12, CH.x1 - 0.12]) for (const s of [-1, 1]) g.add(S.ring(0.035, 0.018, 0.02, N, { axis: 'z', pos: [x, CH.y0 - 0.01, s * (CH.z + 0.01)] }));
  return g;
}

/** Vérin stabilisateur vertical (coin du châssis) : puits, vérin, sabot. */
function stabilisateur(S, x, z) {
  const g = S.group(
    S.cyl(0.055, 0.46, JAUNE, { pos: [0, 0.4, 0] }),
    S.cyl(0.06, 0.05, JAUNE, { pos: [0, 0.65, 0] }),
    S.cyl(0.035, 0.18, 'chrome', { pos: [0, 0.12, 0] }),
    S.cyl(0.07, 0.025, SOMBRE, { pos: [0, 0.03, 0] }),
    S.box(0.09, 0.06, 0.07, SOMBRE, { r: 0.004, pos: [0, 0.55, 0.065 * Math.sign(z)] }),
    bx(S, -0.07, 0.07, 0.56, CH.y1, -Math.sign(z) * 0.06, 0, JAUNE, 0.003),
  );
  return at(S, g, [x, 0, z]);
}

/**
 * Stabilisateur (CM31106), vérin vertical à clapet piloté intégré, montré à l'avant droit. Les pièces
 * internes (piston, tête, clapets) sont dans le fût : l'éclaté les sort par le bas et sur le côté.
 */
export function P02(api) {
  const { S } = api;
  const put = poseur(api);
  const x = 1.36, z = CH.z + 0.07, sz = 1;
  const P = (dx, y, dz = 0) => [x + dx, y, z + dz];
  put('38', S.group(S.shell(0.055, 0.045, 0.46, JAUNE, { pos: P(0, 0.4) }), S.cyl(0.06, 0.05, JAUNE, { pos: P(0, 0.65) })), [0, 0, 0]);
  put('32', S.group(S.shell(0.045, 0.04, 0.4, SOMBRE, { pos: P(0, 0.42) })), [0, 0, 0.15]);
  put('31', S.group(S.ring(0.044, 0.018, 0.04, SOMBRE, { pos: P(0, 0.19) })), [0, -0.25, 0]);
  put('27', S.group(S.ring(0.058, 0.02, 0.012, SOMBRE, { pos: P(0, 0.165) })), [0, -0.3, 0]);
  put('16', S.group(S.cyl(0.035, 0.42, 'chrome', { pos: P(0, 0.2) }), S.cyl(0.07, 0.025, SOMBRE, { pos: P(0, 0.03) })), [0, -0.45, 0]);
  put('21', S.group(S.cyl(0.04, 0.05, SOMBRE, { pos: P(0, 0.4) })), [0, -0.15, 0.25]);
  put('20', S.group(S.torus(0.036, 0.002, ACIER, { pos: P(0, 0.375) })), [0, -0.12, 0.3]);
  put('25', boulon(S, 0.375, 1, P(0, 0.43)), [0, -0.1, 0.35]);
  put('26', S.washer(0.012, 0.006, 0.002, VIS, { pos: P(0, 0.428) }), [0, -0.1, 0.32]);
  // Corps de valve sur le côté du fût, bouchons, clapets anti-retour, vis.
  const vx = 0, vz = sz * 0.075;
  put('6', S.box(0.09, 0.06, 0.05, SOMBRE, { r: 0.004, pos: P(vx, 0.55, vz) }), [0, 0, 0.2]);
  for (const dy of [-0.015, 0.015]) put('2', S.group(S.cyl(0.008, 0.03, 'brass', { axis: 'x', pos: P(0.06, 0.55 + dy, vz) })), [0.15, 0, 0.2]);
  put('1', S.group(S.nut(0.016, 0.01, ACIER, { axis: 'x', pos: P(-0.05, 0.55, vz) })), [-0.15, 0, 0.2]);
  [[-0.03, 0.585], [0, 0.585], [0.03, 0.585], [-0.03, 0.515], [0.03, 0.515]].forEach(([dx, y]) => put('5', S.group(S.cyl(0.006, 0.006, ACIER, { pos: P(dx, y + (y > 0.55 ? 0.003 : -0.003), vz) })), [0, y > 0.55 ? 0.12 : -0.12, 0.2]));
  put('9', S.group(S.cyl(0.006, 0.006, ACIER, { axis: 'z', pos: P(0, 0.55, vz + 0.028) })), [0, 0, 0.35]);
  for (const [dx, dy] of [[-0.035, -0.02], [-0.035, 0.02], [0.035, -0.02], [0.035, 0.02]]) put('13', boulon(S, 0.25, 1, P(dx, 0.55 + dy, vz + 0.025), 'z'), [0, 0, 0.3]);
  put('33', S.fitting(0.004, 0.014, 'brass', { pos: P(0, 0.678, -0.03) }), [0, 0.15, 0]);
  return { view: { dir: [1, 0.4, 0.8] } };
}

/** Coffre de 18 × 18 × 24 po (CP11003), posé dans la baie devant la cassette. */
function coffre(S) {
  const g = S.group(
    bx(S, -9 * IN, 9 * IN, 0, 18 * IN, -12 * IN, 12 * IN, NOIR, 0.006),
    bx(S, -9.2 * IN, 9.2 * IN, 17.2 * IN, 18.4 * IN, -12.2 * IN, 12.2 * IN, NOIR, 0.004),
    S.box(0.1, 0.02, 0.03, ACIER, { r: 0.004, pos: [0, 15 * IN, -12.3 * IN] }),
  );
  return at(S, g, [0.4, CH.y1 + 0.02, 0.3], [0, Math.PI / 2, 0]); // à droite de la cassette
}

/** Marche escamotable sous la plateforme arrière (CX005352). */
export function P08(api) {
  const { S } = api;
  const put = poseur(api);
  const X0 = -1.72, X1 = -1.42, Y = 0.12, Z0 = -0.5, Z1 = -0.1, ZM = (Z0 + Z1) / 2;
  put('1', S.group(
    bx(S, X0, X1, Y - 0.03, Y, Z0, Z1, VERT, 0.002),
    ...reparti(Z0 + 0.03, Z1 - 0.03, 9).map((z) => bx(S, X0 + 0.01, X1 - 0.01, Y - 0.03, Y + 0.004, z - 0.002, z + 0.002, VERT, 0)),
  ), [-0.15, 0, 0]);
  for (const z of [Z0, Z1]) put('2', bx(S, X0, X1, Y - 0.05, Y + 0.1, z - 0.006, z + 0.006, CAOUT, 0.002), [0, 0, (z - ZM) * 1.5]);
  // Quatre supports : du bas de la plateforme jusqu'à la marche.
  for (const z of [Z0 + 0.015, Z1 - 0.015]) for (const x of [X1 - 0.02, X1 + 0.02]) put('3', bx(S, x - 0.012, x + 0.012, Y, PLAT.y - 0.02, z - 0.012, z + 0.012, VERT, 0.002), [0.1, 0.1, 0]);
  put('4', bx(S, X0, X0 + 0.03, Y - 0.06, Y - 0.03, Z0, Z1, VERT, 0.002), [-0.2, -0.05, 0]);
  put('5', bx(S, X1 - 0.03, X1, Y - 0.06, Y - 0.03, Z0, Z1, VERT, 0.002), [0.1, -0.08, 0]);
  // 16 boulons 3/8 et écrous : huit par plaque de caoutchouc.
  for (const z of [Z0, Z1]) {
    const s = z > ZM ? 1 : -1;
    for (const x of reparti(X0 + 0.04, X1 - 0.04, 4)) for (const dy of [-0.03, 0.06]) {
      put('6', boulon(S, 0.375, 2.25, [x, Y + dy, z + s * 0.007], s > 0 ? 'z' : '-z'), [0, 0, s * 0.3]);
      put('7', ecrou(S, 0.375, [x, Y + dy, z - s * 0.05], 'z'), [0, 0, -s * 0.1]);
    }
  }
  // Plaques d'attache sous la plateforme, quatre boulons 1/2 (axes d'articulation de la marche).
  for (const z of [Z0, Z1]) put('8', bx(S, X1 - 0.06, X1 + 0.06, PLAT.y - 0.03, PLAT.y - 0.02, z - 0.04, z + 0.04, VERT, 0.002), [0, 0.15, 0]);
  for (const z of [Z0, Z1]) for (const dx of [-0.03, 0.03]) {
    const p = [X1 + dx, PLAT.y - 0.06, z + (z > ZM ? 0.03 : -0.03)];
    const ax = z > ZM ? 'z' : '-z';
    put('9', boulon(S, 0.5, 4, p, ax), [0, 0.1, (z - ZM) * 1.2]);
    put('10', ecrou(S, 0.5, [p[0], p[1], z - (z > ZM ? 0.07 : -0.07)], 'z'), [0, 0.1, -(z - ZM) * 0.6]);
    put('11', S.washer(0.6 * IN, 0.27 * IN, 0.12 * IN, VIS, { axis: 'z', pos: [p[0], p[1], z - (z > ZM ? 0.065 : -0.065)] }), [0, 0.1, -(z - ZM) * 0.5]);
    put('12', rondelle(S, 0.5, [p[0], p[1], p[2] - (z > ZM ? 0.002 : -0.002)], 'z'), [0, 0.1, (z - ZM) * 1.1]);
  }
  return { view: { dir: [-1, 0.5, -0.6] } };
}

// ------------------------------------------------------------------ structure de commande (P10)

/** Vis et rondelles sur le pourtour d'une tôle verticale (nx sur la longueur, ny sur la hauteur), en un maillage. */
function visTole(S, xa, xb, ya, yb, nx, ny, z, axis) {
  const pts = [];
  for (const x of reparti(xa, xb, nx)) for (const y of reparti(ya, yb, ny)) if (x === xa || x === xb || y === ya || y === yb) pts.push([x, y, z]);
  return S.group(S.boltSet(pts, 0.3125 * IN, 0.4 * IN, VIS, { axis }));
}

/**
 * Structure de commande (CX024310) : module arrière. Plateforme de l'opérateur à l'arrière gauche (plancher en
 * grille), compartiment moteur à droite et devant, panneaux, main courante verte autour de la plateforme.
 */
export function P10(api) {
  const { S } = api;
  const put = poseur(api);
  const { x0, x1, y0, y1, z } = CF;
  const t = 0.006;
  // Ossature : cornières aux arêtes du module, plancher en grille de la plateforme et son bac.
  const os = S.group();
  for (const [x, zz] of [[x0, z], [x1, z], [x1, -z], [PLAT.x1, -z], [PLAT.x1, PLAT.z1], [x0, PLAT.z1]]) {
    const xc = x === x0 ? x + 0.012 : x, zc = Math.abs(zz) === z ? zz - Math.sign(zz) * 0.024 : zz; // en retrait des tôles
    os.add(bx(S, xc - 0.02, xc + 0.02, y0, y1, zc - 0.02, zc + 0.02, JAUNE, 0.003));
    if (x === x0 || x === PLAT.x1) os.add(bx(S, xc - 0.02, xc + 0.02, y0 - 0.3, y0, zc - 0.02, zc + 0.02, CHASSIS, 0.003));
  }
  os.add(bx(S, PLAT.x0, PLAT.x1, PLAT.y - 0.03, PLAT.y - 0.012, PLAT.z0, PLAT.z1, CHASSIS, 0.002));
  // Tablette noire au-dessus du bac, à gauche et au fond : boîte électrique et extincteur y sont posés (photo arrière).
  os.add(bx(S, PLAT.x0 - 0.01, PLAT.x0 + 0.3, y0 - 0.008, y0, PLAT.z0, PLAT.z0 + 0.3, CHASSIS, 0.002), bx(S, PLAT.x1 - 0.17, PLAT.x1, y0 - 0.008, y0, PLAT.z0, PLAT.z1 - 0.004, CHASSIS, 0.002));
  for (const zz of reparti(PLAT.z0 + 0.03, PLAT.z1 - 0.03, 12)) os.add(bx(S, PLAT.x0, PLAT.x1, PLAT.y, PLAT.y + 0.012, zz - 0.002, zz + 0.002, 'zinc', 0));
  for (const xx of reparti(PLAT.x0 + 0.02, PLAT.x1 - 0.02, 5)) os.add(bx(S, xx - 0.003, xx + 0.003, PLAT.y, PLAT.y + 0.011, PLAT.z0, PLAT.z1, 'zinc', 0));
  os.add(bx(S, PLAT.x0, PLAT.x1, PLAT.y - 0.15, PLAT.y - 0.03, PLAT.z0, PLAT.z0 + 0.01, CHASSIS, 0.002));
  for (const x of [x0 + 0.02, x1 - 0.02]) os.add(bx(S, x - 0.02, x + 0.02, y1 - 0.04, y1, x === x0 + 0.02 ? PLAT.z1 : -z, z, JAUNE, 0.003));
  // Cloison entre la plateforme et le compartiment du moteur (photo arrière).
  os.add(bx(S, PLAT.x0, PLAT.x1, PLAT.y - 0.03, y1 - 0.05, PLAT.z1 - 0.003, PLAT.z1 + 0.003, JAUNE, 0.001));
  put('5', os, [0, 0.1, 0]);
  // Panneau avant (côté baie), panneau arrière (au-dessus du refroidisseur), mur avant de la plateforme.
  put('2', bx(S, x1 - t, x1, y0, y1, -z, z, JAUNE, 0.002), [0.35, 0, 0]);
  put('6', S.group(bx(S, PLAT.x1 - t, PLAT.x1, y0, y1 - 0.12, PLAT.z0, PLAT.z1, JAUNE, 0.002), bx(S, PLAT.x1 - t, PLAT.x1, PLAT.y, y0, PLAT.z0, PLAT.z1, CHASSIS, 0.002),
    bx(S, PLAT.x1 - t - 0.004, PLAT.x1 - t, 0.98, 1.1, -0.045, 0.005, JAUNE, 0.001), bx(S, PLAT.x1 - t - 0.007, PLAT.x1 - t - 0.004, 1.0, 1.08, -0.028, -0.012, 'brass', 0.001)), [-0.3, 0, -0.1]);
  // Flanc gauche (grande tôle ajourée, de la plateforme à la baie) et flanc droit.
  // Flanc gauche (photo de côté : grande tôle « SANDVIK DA201 » avec une grille), fermant la plateforme.
  // Au-delà de la plateforme, le flanc s'arrête : bac noir en bas, tôle d'acier nue derrière la boîte électrique.
  const xg = PLAT.x1 - 0.004, yc = y1 - 0.105; // yc : bas du couvercle rabattu sur les flancs
  put('12', S.group(bx(S, x0, PLAT.x1, PLAT.y - 0.15, y0, -z, -z + t, CHASSIS, 0.002), bx(S, xg, x1, y0 + 0.012, yc - 0.003, -z, -z + t, JAUNE, 0.004),
    bx(S, -1.24, xg - 0.004, y0, y1 - 0.12, -z, -z + t, 'inox', 0.002),
    bx(S, xg, x1, yc, y1 - 0.002, -z - 0.005, -z + 0.001, JAUNE, 0.002), S.box(0.03, 0.012, 0.012, ACIER, { r: 0.002, pos: [xg + 0.02, yc - 0.01, -z - 0.006] }),
    grillePerforee('gauche', 0.36, 0.35, [-0.365, 1.095, -z - 0.0015], Math.PI),
    visTole(S, xg + 0.03, x1 - 0.02, y0 + 0.04, yc - 0.022, 5, 4, -z, '-z'), visTole(S, xg + 0.03, x1 - 0.02, yc + 0.05, yc + 0.052, 4, 1, -z - 0.005, '-z')), [0, 0, -0.35]);
  // Flanc droit : caisson du moteur à l'arrière (lettres ajourées), en relief, sur un longeron d'acier à deux passages de
  // fourche ; tôle à grilles devant, avec le logement de l'arrêt d'urgence (photo de côté).
  const lg = S.extrude([[x0, y0], [-0.6, y0], [-0.6, y0 + 0.07], [x0, y0 + 0.07]], 0.02, FONTE, { holes: [-1.2, -0.8].map((x) => [[x - 0.07, y0 + 0.018], [x + 0.07, y0 + 0.018], [x + 0.07, y0 + 0.052], [x - 0.07, y0 + 0.052]]) });
  const coin = (xa, xb, ya, yb, rr) => { const q = []; for (const [cx, cy, a0] of [[xb - rr, ya + rr, -90], [xb - rr, yb - rr, 0], [xa + rr, yb - rr, 90], [xa + rr, ya + rr, 180]]) for (let k = 0; k <= 4; k++) { const a = ((a0 + k * 22.5) * Math.PI) / 180; q.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return q; };
  const caisson = S.extrude(coin(x0 + 0.004, -0.606, y0 + 0.076, y1 - 0.004, 0.022), 0.02, ROUGE, { bevel: 0.005, center: false });
  caisson.position.z = z - 0.012;
  put('13', S.group(at(S, lg, [0, 0, z - 0.008]), bx(S, x0 + 0.01, -0.61, y0 + 0.004, y0 + 0.07, z - 0.05, z - 0.03, NOIR, 0),
    caisson, visTole(S, x0 + 0.03, -0.632, y0 + 0.102, y1 - 0.03, 3, 3, z + 0.013, 'z'),
    grilleMRI(0.68, 0.24, [-1.0, 1.05, z + 0.0145], 0),
    bx(S, -0.6, x1, y0 + 0.012, yc - 0.003, z - t, z, JAUNE, 0.004), bx(S, -0.6, x1, yc, y1 - 0.002, z - 0.001, z + 0.005, JAUNE, 0.002),
    visTole(S, -0.58, x1 - 0.02, y0 + 0.035, yc - 0.022, 3, 3, z, 'z'), visTole(S, -0.58, x1 - 0.02, yc + 0.05, yc + 0.052, 2, 1, z + 0.005, 'z'),
    bx(S, -0.57, -0.42, 0.715, 0.875, z + 0.0005, z + 0.0015, 'gunmetal', 0), S.box(0.055, 0.065, 0.02, FONTE, { r: 0.004, pos: [-0.495, 0.8, z + 0.01] }), S.cyl(0.018, 0.018, 'fluoRed', { axis: 'z', pos: [-0.495, 0.805, z + 0.028] }),
    grillePerforee('haute', 0.13, 0.27, [-0.48, 1.12, z + 0.0015], 0), grillePerforee('basse', 0.13, 0.28, [-0.28, 0.86, z + 0.0015], 0)), [0, 0, 0.35]);
  // Dessus en deux tôles : gauche (devant la plateforme) et droite (au-dessus du moteur).
  const visDessus = (xa, xb, za, zb, nx, nz) => { const q = []; for (const x of reparti(xa, xb, nx)) for (const zz of reparti(za, zb, nz)) if (x === xa || x === xb || zz === za || zz === zb) q.push([x, y1 + t, zz]); return S.boltSet(q, 0.3125 * IN, 0.4 * IN, VIS, { axis: 'y' }); };
  put('17', S.group(bx(S, PLAT.x1, x1, y1 - 0.004, y1 + t, -z - 0.005, -0.004, JAUNE, 0.005), visDessus(PLAT.x1 + 0.03, x1 - 0.025, -z + 0.03, -0.03, 4, 3)), [0, 0.3, -0.1]);
  put('1', S.group(bx(S, x0, -0.605, y1 - 0.004, y1 + t, 0.004, z + 0.008, ROUGE, 0.006), bx(S, -0.6, x1, y1 - 0.004, y1 + t, 0.001, z + 0.005, JAUNE, 0.005),
    visDessus(x0 + 0.03, -0.635, 0.035, z - 0.022, 3, 3), visDessus(-0.575, x1 - 0.025, 0.035, z - 0.025, 3, 3)), [0, 0.3, 0.1]);
  // Main courante verte : rail du flanc gauche de la plateforme et poteau du coin droit.
  const hr = [[x0 + 0.02, y0, -z + 0.02], [x0 + 0.02, y0 + 0.1, -z - 0.03], [x0 + 0.02, y1 - 0.12, -z - 0.03], [PLAT.x1 - 0.05, y1 - 0.12, -z - 0.03], [PLAT.x1 - 0.05, y1 + 0.05, -z + 0.1], [PLAT.x1 - 0.05, y1 + 0.05, -0.15]];
  put('7', S.group(S.tube(arrondi(hr, 0.06), 0.016, VERT, { sharp: true, radial: 12 }), bx(S, x0 - 0.02, x0 + 0.06, y0, y0 + 0.006, -z - 0.01, -z + 0.06, VERT, 0.002)), [-0.3, 0.2, 0]);
  // Supports sur le mur avant de la plateforme : support et monture pivotante du panneau principal (flanc gauche), biellette.
  put('3', bx(S, x0 + 0.05, x0 + 0.1, y0 + 0.1, y0 + 0.14, -z - 0.06, -z, JAUNE, 0.002), [0, 0, -0.3]);
  put('8', bx(S, x0 + 0.1, x0 + 0.14, y0 + 0.05, y1 - 0.2, -z - 0.04, -z + 0.021, JAUNE, 0.002), [0, 0, -0.45]);
  put('9', bx(S, x0 + 0.1, x0 + 0.14, y1 - 0.36, y1 - 0.24, -z - 0.06, -z - 0.04, SOMBRE, 0.002), [0, 0, -0.55]);
  put('4', barre(S, [x0 + 0.12, y1 - 0.32, -z - 0.05], [x0 + 0.2, y1 - 0.32, -z - 0.008], 0.008, ACIER), [0, 0, -0.6]);
  // Deux montures du poste de translation (flanc gauche de la plateforme), support d'arrêt d'urgence (dessus).
  for (const dx of [-0.05, 0.05]) put('10', bx(S, -1.2 + dx - 0.015, -1.2 + dx + 0.015, y1 - 0.42, y1 - 0.38, -z + 0.01, -z + 0.05, JAUNE, 0.002), [0, 0, 0.2]);
  put('11', bx(S, PLAT.x1 - 0.08, PLAT.x1, y1 - 0.06, y1, -0.6, -0.5, JAUNE, 0.002), [-0.2, 0.2, 0]);
  // Plaque du distributeur de translation à 6 sections, en haut du mur avant de la plateforme.
  // Plastron incliné devant les leviers, joues et plaque d'identification des sections ; arceau de garde (photo arrière).
  const pl = [[-1.17, y1 - 0.085], [-1.08, y1 + 0.085], [-1.074, y1 + 0.082], [-1.162, y1 - 0.085]];
  const plast = S.extrude(pl, 0.5, JAUNE);
  const joues = [-0.56, -0.06].map((zz) => at(S, S.extrude([[-1.17, y1 - 0.085], [-1.08, y1 + 0.085], [PLAT.x1, y1 + 0.085], [PLAT.x1, y1 - 0.085]], 0.005, JAUNE), [0, 0, zz]));
  put('18', S.group(bx(S, PLAT.x1 - 0.12, PLAT.x1 - t, y1 - 0.12, y1 - 0.1, -0.5, -0.12, JAUNE, 0.002), at(S, plast, [0, 0, -0.31]), ...joues, plastronLeviers(0.44, 0.13, [-1.1275, y1 - 0.0005, -0.31], Math.atan2(0.09, 0.17)),
    S.tube(arrondi([[-1.0, y1 + 0.004, -0.6], [-1.0, y1 + 0.27, -0.58], [-1.0, y1 + 0.27, -0.02], [-1.0, y1 + 0.004, 0.0]], 0.06), 0.014, JAUNE, { sharp: true, radial: 12 })), [-0.3, 0.15, 0]);
  // Support du reniflard, de la goulotte de remplissage, fer plat.
  put('14', bx(S, -0.55, -0.47, y1 + t, y1 + 0.02, 0.4, 0.45, JAUNE, 0.002), [0, 0.35, 0]);
  put('16', bx(S, -0.9, -0.78, y1 + t, y1 + 0.02, -0.52, -0.42, JAUNE, 0.002), [0, 0.35, -0.1]);
  put('15', bx(S, x0, x1, y0 + 0.01, y0 + 0.04, z, z + 0.008, JAUNE, 0.001), [0, -0.05, 0.4]);
  // Chaîne de sécurité, décrochée : pendue au haut du poteau gauche, en boucle le long du poteau (photo arrière).
  const ch = [];
  const cc = new THREE.CatmullRomCurve3([[x0 + 0.005, y1 - 0.14, -z - 0.03], [x0 - 0.02, y1 - 0.3, -z - 0.045], [x0 - 0.012, 0.86, -z - 0.05], [x0 - 0.015, 0.8, -z - 0.02], [x0 - 0.02, 0.88, -z + 0.015], [x0 - 0.005, y1 - 0.24, -z - 0.012]].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const nc = Math.round(cc.getLength() / 0.019), mc = S.torus(0.012, 0.0034, FONTE);
  for (let i = 0; i <= nc; i++) {
    const m = mc.clone(), T = cc.getTangentAt(i / nc);
    m.position.copy(cc.getPointAt(i / nc));
    const X = new THREE.Vector3(0, 0, 1).cross(T).normalize(), Z = T.clone().cross(X);
    m.quaternion.setFromRotationMatrix(i % 2 ? new THREE.Matrix4().makeBasis(X, Z, T) : new THREE.Matrix4().makeBasis(Z, X.clone().negate(), T));
    m.scale.set(0.72, 1, 1); ch.push(m);
  }
  put('19', S.group(...ch), [-0.25, 0, 0]);
  return { view: { dir: [-1, 0.6, -0.5] } };
}

// ------------------------------------------------------------------ moteur (P04), réservoir à carburant (P05)

/** Bloc moteur Deutz TD 2011 L04i (4 cylindres en ligne), axe le long de X, ventilateur vers le refroidisseur arrière. */
function blocMoteur(S) {
  return S.group(
    bx(S, -1.1, -0.72, 0.7, 1.04, 0.13, 0.47, 'blue', 0.02),
    bx(S, -1.08, -0.74, 1.04, 1.14, 0.16, 0.44, 'blue', 0.015),
    bx(S, -1.06, -0.76, 1.14, 1.18, 0.18, 0.42, NOIR, 0.01),
    S.cyl(0.17, 0.06, NOIR, { axis: 'x', pos: [-0.69, 0.88, 0.3] }), // carter de volant
    bx(S, -1.16, -1.1, 0.74, 1.08, 0.11, 0.49, NOIR, 0.01), // boîtier de distribution
    S.cyl(0.15, 0.04, 'grey', { axis: 'x', pos: [-1.19, 0.95, 0.32] }), // ventilateur
  );
}

export function P04(api) {
  const { S } = api;
  const put = poseur(api);
  api.add(blocMoteur(S));
  put('1', S.filterCanister(0.05, 0.14, 'white', { head: 'darkSteel' }), [0, 0, 0.3]).position.set(-0.95, 0.78, 0.51);
  put('2', S.filterCanister(0.04, 0.12, 'white', { head: 'darkSteel' }), [0, 0, 0.3]).position.set(-0.82, 0.9, 0.5);
  put('3', S.group(S.torus(0.1, 0.006, NOIR, { axis: 'x', pos: [-1.175, 0.88, 0.3] })), [-0.25, 0, 0]);
  put('4', S.group(bx(S, -1.175, -1.165, 0.74, 1.08, 0.12, 0.48, NOIR, 0.004)), [-0.4, 0, 0]);
  // Filtre à air sur le dessus du module (photos de côté) : élément extérieur et élément intérieur de sécurité.
  // Boîtier avec sa prise d'air : tuyau gris montant à l'arrière, coude tourné vers l'arrière (photos de côté et arrière).
  const ya = CF.y1 + 0.14;
  put('5', S.group(S.shell(0.11, 0.08, 0.32, 'charcoal', { axis: 'x', pos: [-0.95, ya, 0.38] }),
    S.tube([[-1.11, ya, 0.38], [-1.19, ya, 0.34], [-1.21, ya + 0.12, 0.3], [-1.21, 1.86, 0.3], [-1.24, 1.95, 0.3], [-1.33, 1.96, 0.3]], 0.042, 'grey', { radial: 16 }),
    S.ring(0.05, 0.04, 0.02, 'darkSteel', { axis: 'y', pos: [-1.21, ya + 0.16, 0.3] })), [0, 0.2, 0.2]);
  put('6', S.group(S.shell(0.078, 0.055, 0.3, 'cream', { axis: 'x', pos: [-0.95, CF.y1 + 0.14, 0.38] })), [0, 0.35, 0.45]);
  put('7', bx(S, -0.85, -0.81, 1.04, 1.12, 0.47, 0.51, SOMBRE, 0.003), [0, 0.1, 0.25]);
  put('8', S.group(S.cyl(0.01, 0.05, ACIER, { axis: 'z', pos: [-0.83, 1.1, 0.52] })), [0, 0.15, 0.35]);
  put('9', S.cable([[-0.83, 1.1, 0.53], [-0.85, 1.2, 0.2], [-0.95, 1.3, -0.2]], 0.004), [0, 0.2, 0.3]);
  return { view: { dir: [0.6, 0.5, 1] } };
}

/** Réservoir à carburant (CX002417), compartiment avant gauche du module arrière. */
export function P05(api) {
  const { S } = api;
  const put = poseur(api);
  const T = { x0: -0.92, x1: -0.62, y0: 0.68, y1: 1.0, z0: -0.58, z1: -0.22 };
  put('8', bx(S, T.x0, T.x1, T.y0, T.y1, T.z0, T.z1, JAUNE, 0.012), [0, -0.15, 0]);
  const cx = -0.7, cz = -0.32;
  put('10', S.ring(0.045, 0.025, 0.003, NOIR, { pos: [cx, T.y1 + 0.0015, cz] }), [0, 0.15, 0]);
  put('9', S.group(S.cyl(0.045, 0.006, JAUNE, { pos: [cx, T.y1 + 0.006, cz] })), [0, 0.22, 0]);
  put('7', S.group(S.cyl(0.012, 0.25, ACIER, { pos: [cx, T.y1 - 0.12, cz] }), S.cyl(0.02, 0.03, NOIR, { pos: [cx, T.y1 + 0.025, cz] })), [0, 0.32, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, p = [cx + Math.cos(a) * 0.036, T.y1 + 0.009, cz + Math.sin(a) * 0.036];
    put('1', boulon(S, 0.25, 0.5, [p[0], p[1] + 0.001, p[2]]), [0, 0.3, 0]);
    put('16', rondelle(S, 0.25, p), [0, 0.27, 0]);
  }
  // Goulotte de remplissage (boyau de 2 po) jusqu'au dessus du module, bouchon, colliers.
  const fz = -0.47, fx = -0.84;
  put('4', S.group(S.cyl(1.25 * IN, CF.y1 - T.y1, NOIR, { pos: [fx, (T.y1 + CF.y1) / 2, fz] })), [0, 0.2, -0.1]);
  put('5', S.group(S.cyl(1.2 * IN, 0.08, ACIER, { pos: [fx, CF.y1 + 0.02, fz] })), [0, 0.35, -0.1]);
  put('6', S.group(S.cyl(1.5 * IN, 0.03, NOIR, { pos: [fx, CF.y1 + 0.075, fz] })), [0, 0.45, -0.1]);
  put('12', S.group(S.nut(2.5 * IN, 0.6 * IN, ACIER, { pos: [-0.8, T.y1 + 0.007, -0.45] })), [0, 0.15, 0.05]);
  put('13', S.fitting(0.4 * IN, 1.2 * IN, 'brass', { pos: [-0.8, T.y1 + 0.03, -0.45] }), [0, 0.22, 0.05]);
  put('14', S.fitting(0.4 * IN, 1 * IN, 'brass', { elbow: true, pos: [-0.66, T.y0 + 0.05, T.z1 + 0.012] }), [0, 0, 0.15]);
  put('15', S.fitting(0.4 * IN, 1 * IN, 'brass', { elbow: true, pos: [-0.66, T.y0 + 0.1, T.z1 + 0.012] }), [0, 0, 0.15]);
  put('11', S.group(S.tube([[-0.8, T.y1 + 0.05, -0.45], [-0.78, T.y1 + 0.1, -0.15], [-0.75, 0.95, 0.12]], 0.005, ACIER, { radial: 8 })), [0, 0.25, 0.1]);
  // Boyau de carburant de 145 po (alimentation et retour vers le moteur), quatre colliers.
  const bpts = [[-0.66, T.y0 + 0.05, T.z1 + 0.03], [-0.66, 0.7, -0.05], [-0.75, 0.74, 0.12], [-0.82, 0.82, 0.48]];
  put('3', S.hose(bpts, 0.008), [0, 0, 0.25]);
  for (const p of [bpts[0], bpts[3], [-0.66, T.y0 + 0.1, T.z1 + 0.03], [fx, T.y1 + 0.18, fz]]) {
    put('2', S.group(S.torus(0.012, 0.0025, VIS, { axis: 'x', pos: p })), [0, 0.05, 0.28]);
  }
  return { view: { dir: [0.6, 0.6, -1] } };
}

/** Porte d'accès aux batteries (CX004418) : coffre bas sous le refroidisseur, à l'arrière droit (décalques 24 V). */
export function P06(api) {
  const { S } = api;
  const put = poseur(api);
  put('1', S.group(bx(S, CF.x0 - 0.012, CF.x0, 0.24, 0.62, 0.06, 0.56, ROUGE, 0.004),
    ...[0.32, 0.54].map((y) => S.cyl(0.012, 0.06, ACIER, { pos: [CF.x0 - 0.012, y, 0.57] })), etiquettesBatterie(0.46, 0.35, [CF.x0 - 0.0135, 0.43, 0.31], -Math.PI / 2)), [-0.25, 0, 0]);
  put('2', S.group(bx(S, CF.x0 - 0.022, CF.x0 - 0.012, 0.5, 0.56, 0.25, 0.35, ACIER, 0.003), S.box(0.004, 0.044, 0.07, 'gunmetal', { r: 0.001, pos: [CF.x0 - 0.0225, 0.53, 0.3] }), S.box(0.012, 0.015, 0.05, ACIER, { r: 0.002, pos: [CF.x0 - 0.028, 0.525, 0.3] })), [-0.4, 0, 0]);
  return { view: { dir: [-1, 0.3, 0.3] } };
}

/** Tour d'éclairage (CX004690) : poteau au coin arrière droit, phare sous capot orange. */
export function P07(api) {
  const { S } = api;
  const put = poseur(api);
  const x = -1.0, z = CF.z - 0.05, yh = 2.0;
  put('3', S.group(bx(S, x - 0.06, x + 0.06, CF.y1 + 0.006, CF.y1 + 0.03, z - 0.06, z + 0.06, JAUNE, 0.004), S.cyl(0.012, 0.1, ACIER, { axis: 'x', pos: [x, CF.y1 + 0.06, z] })), [0, 0.1, 0.15]);
  put('2', S.group(S.cyl(0.035, yh - CF.y1 - 0.15, JAUNE, { pos: [x, (CF.y1 + yh - 0.15) / 2 + 0.02, z] })), [0, 0.15, 0.25]);
  put('4', S.group(bx(S, x - 0.04, x + 0.04, yh - 0.17, yh - 0.11, z - 0.06, z + 0.06, JAUNE, 0.004)), [0, 0.35, 0.25]);
  put('1', S.group(bx(S, x - 0.17, x + 0.06, yh - 0.11, yh, z - 0.14, z + 0.14, JAUNE, 0.004), bx(S, x - 0.17, x - 0.16, yh - 0.2, yh - 0.11, z - 0.14, z + 0.14, JAUNE, 0.003)), [0, 0.5, 0.25]);
  return { view: { dir: [-0.5, 0.4, 1] } };
}

/** Support du pupitre de télécommande (CX020887), dans la baie : tube, pied arrière, cadre entre deux joues. */
/** Pupitre de télécommande, posé sur son support (feuille P09). */
function pupitre(S) {
  // Pupitre de télécommande (photo) : coffret rouge, dessus noir ; deux manettes à soufflet sur platine carrée aux
  // deux bouts, arrêt d'urgence (champignon rouge) au milieu, voyant ambre dessous, commutateur à clé, étiquettes.
  const yb = 0.905, { x: px, z: pz } = PUP;
  const yt = yb + 0.104;
  const pup = S.group(bx(S, px - 0.22, px + 0.22, yb, yb + 0.1, pz - 0.12, pz + 0.12, ROUGE, 0.008),
    bx(S, px - 0.215, px + 0.215, yb + 0.1, yt, pz - 0.115, pz + 0.115, NOIR, 0.002),
    bx(S, px - 0.2, px + 0.2, yb + 0.012, yb + 0.03, pz + 0.12, pz + 0.123, 'inox', 0.001));
  for (const dx of [-0.155, 0.155]) {
    pup.add(bx(S, px + dx - 0.04, px + dx + 0.04, yt, yt + 0.006, pz - 0.04, pz + 0.04, 'gunmetal', 0.003));
    for (const [ax, az] of [[-0.032, -0.032], [-0.032, 0.032], [0.032, -0.032], [0.032, 0.032]]) pup.add(S.cyl(0.004, 0.003, VIS, { pos: [px + dx + ax, yt + 0.0075, pz + az] }));
    // Soufflet de caoutchouc, tige, poignée ergonomique légèrement penchée vers l'opérateur.
    pup.add(at(S, S.group(S.shell(0.026, 0.012, 0.035, CAOUT, { pos: [0, 0.0175, 0] })), [px + dx, yt + 0.006, pz]));
    pup.add(S.cyl(0.006, 0.03, ACIER, { pos: [px + dx, yt + 0.05, pz] }));
    const poignee = at(S, S.group(S.cyl(0.016, 0.07, NOIR, { pos: [0, 0.035, 0] }), S.ball(0.017, NOIR, { pos: [0, 0.07, 0] }),
      S.cyl(0.005, 0.006, 'fluoRed', { axis: 'x', pos: [0.016, 0.06, 0] })), [px + dx, yt + 0.062, pz], [0.12, 0, 0]);
    pup.add(poignee);
    pup.add(at(S, S.nameplate(0.05, 0.018, { material: 'white' }), [px + dx, yt + 0.0015, pz + 0.07], [-Math.PI / 2, 0, 0]));
  }
  pup.add(S.cyl(0.024, 0.012, 'yellow', { pos: [px, yt + 0.006, pz - 0.05] }), S.cyl(0.011, 0.02, ACIER, { pos: [px, yt + 0.02, pz - 0.05] }),
    S.cyl(0.02, 0.014, 'fluoRed', { pos: [px, yt + 0.034, pz - 0.05] }));
  pup.add(S.cyl(0.015, 0.008, 'chrome', { pos: [px, yt + 0.004, pz + 0.005] }), S.ball(0.012, 'lampAmber', { pos: [px, yt + 0.008, pz + 0.005] }));
  pup.add(S.cyl(0.016, 0.006, 'chrome', { pos: [px, yt + 0.003, pz + 0.065] }), S.box(0.004, 0.004, 0.016, NOIR, { pos: [px, yt + 0.007, pz + 0.065] }));
  for (const dz of [-0.08, 0.08]) pup.add(at(S, S.nameplate(0.04, 0.014, { material: 'white' }), [px + 0.06, yt + 0.0015, pz + dz], [-Math.PI / 2, 0, 0]));
  return pup;
}

export function P09(api) {
  const { S } = api;
  const put = poseur(api);
  const { x, z } = PUP;
  const yC = 0.86;
  put('1', S.group(S.cyl(0.025, yC - CH.y1, JAUNE, { pos: [x, (yC + CH.y1) / 2, z] }), S.box(0.2, 0.012, 0.2, JAUNE, { r: 0.004, pos: [x, CH.y1 + 0.006, z] })), [0, 0, 0]);
  put('5', barre(S, [x, yC - 0.08, z], [x - 0.22, CH.y1 + 0.01, z], 0.016, JAUNE), [-0.15, 0, 0]);
  put('2', S.group(S.cyl(0.006, 0.08, ACIER, { axis: 'z', pos: [x, yC - 0.08, z] })), [0, 0, 0.12]);
  put('4', bx(S, x - 0.06, x + 0.06, yC, yC + 0.03, z - 0.08, z + 0.08, JAUNE, 0.003), [0, 0.12, 0]);
  // Cadre : fond et deux joues galvanisées, arceau de protection.
  put('6', S.group(bx(S, x - 0.24, x + 0.24, yC + 0.03, yC + 0.045, z - 0.13, z + 0.13, 'zinc', 0.003),
    bx(S, x - 0.26, x - 0.24, yC + 0.03, yC + 0.25, z - 0.13, z + 0.13, 'zinc', 0.003), bx(S, x + 0.24, x + 0.26, yC + 0.03, yC + 0.25, z - 0.13, z + 0.13, 'zinc', 0.003),
    S.tube([[x - 0.22, yC + 0.1, z - 0.12], [x - 0.22, yC + 0.3, z - 0.12], [x + 0.22, yC + 0.3, z - 0.12], [x + 0.22, yC + 0.1, z - 0.12]], 0.01, 'zinc', { sharp: true, radial: 8 })), [0, 0.25, 0]);
  for (const [dx, dz] of [[-0.25, -0.08], [-0.25, 0.08], [0.25, -0.08], [0.25, 0.08]]) {
    put('3', S.group(S.torus(0.01, 0.0014, ACIER, { axis: 'z', pos: [x + dx, yC + 0.2, z + dz] })), [dx * 0.6, 0.3, 0]);
  }
  for (const dz of [-0.05, 0, 0.05]) {
    put('7', boulon(S, 0.375, 2.25, [x - 0.06, yC + 0.015, z + dz], 'x'), [-0.15, 0.12, 0]);
    put('8', ecrou(S, 0.375, [x + 0.065, yC + 0.015, z + dz], 'x'), [0.15, 0.12, 0]);
    put('9', rondelle(S, 0.375, [x - 0.062, yC + 0.015, z + dz], 'x'), [-0.12, 0.12, 0]);
    put('9', rondelle(S, 0.375, [x + 0.062, yC + 0.015, z + dz], 'x'), [0.12, 0.12, 0]);
    put('10', S.washer(0.3 * IN, 0.2 * IN, 0.09 * IN, VIS, { axis: 'x', pos: [x + 0.064, yC + 0.015, z + dz] }), [0.13, 0.12, 0]);
  }
  for (const [dx, dz] of [[-0.1, -0.1], [-0.1, 0.1], [0.1, -0.1], [0.1, 0.1]]) {
    put('11', boulon(S, 0.3125, 2, [x + dx, yC + 0.05, z + dz]), [0, 0.4, 0]);
    put('12', S.washer(0.26 * IN, 0.17 * IN, 0.08 * IN, VIS, { pos: [x + dx, yC + 0.047, z + dz] }), [0, 0.36, 0]);
  }
  api.add(pupitre(S)); // boîte du pupitre (repère 32 de la vue d'ensemble électrique), sur son support
  return { view: { dir: [0.6, 0.6, 1] } };
}

// ------------------------------------------------------------------ cassette (P11), support de valves (P12)

/** Cassette de tiges (CX026246) : berceau soudé à cinq rangées, sangle d'arrimage et visserie. */
const NV = 4; // berceaux en V (tiges de 3 1/2 po)
const vCas = (k, [a, b] = CAS.bancs[0]) => a + 0.075 + k * ((b - a - 0.15) / (NV - 1));

/**
 * Tiges de forage de 3 1/2 po × 5 pi (train de forage ITH du catalogue) couchées dans la cassette : deux rangs de
 * quatre sur chaque banc, 16 tiges. Deux tiges modèles (jaune, noire), copiées : la géométrie est partagée.
 */
function tigesCassette() {
  const g = [];
  const R = 3.5 * IN / 2;
  const modele = { jaune: piecesITH.tige(5, 'jaune', '3-1-2'), noire: piecesITH.tige(5, 'noire', '3-1-2') };
  CAS.bancs.forEach((banc, nb) => for0(banc, nb));
  function for0(banc, nb) { for (let rang = 0; rang < 2; rang++) for (let k = 0; k < NV; k++) {
    const t = modele[(k + rang + nb) % 3 === 0 ? 'noire' : 'jaune'].clone();
    t.rotation.z = -Math.PI / 2; // filet mâle vers l'avant
    t.position.set(CAS.x0 - 0.02, CAS.y0 + 0.06 + R * Math.SQRT2 + rang * 2 * R * 1.01, vCas(k, banc) + (rang ? 0.004 : 0));
    g.push(t);
  } }
  return g;
}

export function P11(api) {
  const { S } = api;
  const put = poseur(api);
  const { x0, x1, y0, y1, z0, z1 } = CAS;
  const w = S.group();
  // Un cadre par banc (le milieu reste libre pour la colonne et son vérin, à l'avant).
  for (const banc of CAS.bancs) {
    const [a, b] = banc;
    for (const z of [a, b]) w.add(bx(S, x0, x1, y0 + 0.02, y0 + 0.08, z - 0.03, z + 0.03, JAUNE, 0.003));
    for (const x of [x0 + 0.03, x1 - 0.03]) for (const z of [a, b]) w.add(bx(S, x - 0.03, x + 0.03, y0 + 0.02, y1, z - 0.03, z + 0.03, JAUNE, 0.003));
    for (const x of reparti(x0 + 0.03, x1 - 0.03, 4)) {
      const pts = [[a, y0 + 0.1]];
      for (let k = 0; k < NV; k++) { const zc = vCas(k, banc); pts.push([zc - 0.044, y0 + 0.1], [zc, y0 + 0.06], [zc + 0.044, y0 + 0.1]); }
      pts.push([b, y0 + 0.1], [b, y0 + 0.14], [a, y0 + 0.14]);
      const prof = S.extrude(pts, 0.012, JAUNE, { center: false });
      prof.rotation.y = -Math.PI / 2;
      prof.position.set(x + 0.006, 0, 0);
      w.add(prof);
    }
    for (const z of [a, b]) w.add(bx(S, x0, x1, y1 - 0.04, y1, z - 0.03, z + 0.03, JAUNE, 0.003));
    for (const x of [x0 + 0.03, x1 - 0.03]) w.add(S.ring(0.04, 0.02, 0.015, JAUNE, { axis: 'x', pos: [x, y1 + 0.04, (a + b) / 2] }), bx(S, x - 0.03, x + 0.03, y1 - 0.04, y1, a, b, JAUNE, 0.003));
  }
  put('2', w, [0, 0.35, 0]);
  const xs = (x0 + x1) / 2 + 0.15;
  put('1', S.group(S.tube([[xs, y0 + 0.05, z0 - 0.04], [xs, y1 + 0.012, z0 - 0.04], [xs, y1 + 0.012, z1 + 0.04], [xs, y0 + 0.05, z1 + 0.04]], 0.006, 'orange', { sharp: true, radial: 6 })), [0, 0.6, 0]);
  for (const x of [x0 + 0.03, x1 - 0.03]) for (const [a, b] of CAS.bancs) for (const dz of [-0.07, 0.07]) {
    const p = [x, y1 + 0.004, (a + b) / 2 + dz];
    put('3', boulon(S, 0.375, 1.25, [p[0], p[1] + 0.002, p[2]]), [0, 0.6, 0]);
    put('5', rondelle(S, 0.375, p), [0, 0.55, 0]);
    put('7', ecrou(S, 0.375, [p[0], y1 - 0.045, p[2]]), [0, 0.2, 0]);
  }
  for (const x of reparti(x0 + 0.08, x1 - 0.08, 5)) for (const z of [z0, z1]) {
    put('4', boulon(S, 0.75, 1.75, [x, y0 + 0.085, z]), [0, 0.5, 0]);
    put('6', S.washer(0.8 * IN, 0.4 * IN, 0.19 * IN, VIS, { pos: [x, y0 + 0.081, z] }), [0, 0.45, 0]);
  }
  return { view: { dir: [0.7, 0.8, 1] } };
}

/**
 * Support de valves (CX029044), à l'avant : plaque en T (logo et étiquettes des leviers sur les photos), garde à
 * deux phares, distributeur de la grue derrière la plaque, arrêt d'urgence.
 */
export function P12(api) {
  const { S } = api;
  const put = poseur(api);
  const x = CH.x1 + 0.05, yT = 0.92;
  put('1', S.group(
    // Plaque d'une pièce (photo de face) : coins bas coupés en biseau jusqu'au pied étroit.
    at(S, S.extrude([[-0.1, 0.06], [0.1, 0.06], [0.1, 0.27], [0.19, 0.31], [0.33, 0.53], [0.33, yT - 0.015], [0.315, yT], [-0.315, yT], [-0.33, yT - 0.015], [-0.33, 0.53], [-0.19, 0.31], [-0.1, 0.27]].map(([a, b]) => [-a, b]).reverse(), 0.012, JAUNE), [x - 0.006, 0, 0], [0, Math.PI / 2, 0]),
    bx(S, x - 0.1, x - 0.012, 0.06, 0.08, -0.1, 0.1, JAUNE, 0.003),
    bx(S, CH.x1, x - 0.012, 0.5, 0.56, -0.3, 0.3, JAUNE, 0.003),
    S.tube([[x - 0.02, yT - 0.1, -0.45], [x - 0.02, 1.12, -0.45], [x - 0.02, 1.12, 0.45], [x - 0.02, yT - 0.1, 0.45]], 0.012, SOMBRE, { sharp: true, radial: 8 }),
    // Jambes de la garde, en biais jusqu'aux chants de la plaque (photo de face).
    ...[-1, 1].map((s) => S.rod([x - 0.02, yT - 0.1, s * 0.45], [x - 0.016, yT - 0.24, s * 0.322], 0.012, SOMBRE)),
  ), [0.25, 0, 0]);
  put('2', bx(S, CH.x1, x - 0.012, yT - 0.06, yT - 0.02, -0.3, 0.3, JAUNE, 0.003), [0.15, 0.1, 0]);
  put('3', bx(S, x - 0.05, x - 0.012, 0.3, 0.36, 0.1, 0.18, JAUNE, 0.003), [0.2, 0, 0.1]);
  put('4', S.group(bx(S, x, x + 0.002, yT - 0.066, yT - 0.012, -0.3, 0.3, 'inox', 0.001), etiquetteDistributeur(0.59, 0.05, [x + 0.0025, yT - 0.039, 0], Math.PI / 2)), [0.35, 0, 0]);
  // Visserie : 5/16 (étiquette et plaque, 6 + 2 + 4), 3/8 (2 + 2), 1/2 (2), 3/4 (2, au châssis).
  const xa = x + 0.003;
  for (const dz of [-0.2, -0.12, -0.04, 0.04, 0.12, 0.2]) {
    put('5', boulon(S, 0.3125, 1, [xa, yT - 0.0375, dz], 'x'), [0.3, 0, 0]);
    put('19', ecrou(S, 0.3125, [x - 0.03, yT - 0.0375, dz], 'x'), [0.05, 0, 0]);
    put('20', S.washer(0.26 * IN, 0.17 * IN, 0.08 * IN, VIS, { axis: 'x', pos: [x - 0.015, yT - 0.0375, dz] }), [0.1, 0, 0]);
  }
  for (const dz of [-0.28, 0.28]) {
    put('18', boulon(S, 0.3125, 2.25, [xa, 0.52, dz], 'x'), [0.35, 0, 0]);
    put('10', S.washer(0.34 * IN, 0.17 * IN, 0.06 * IN, VIS, { axis: 'x', pos: [x + 0.002, 0.52, dz] }), [0.32, 0, 0]);
    put('20', S.washer(0.26 * IN, 0.17 * IN, 0.08 * IN, VIS, { axis: 'x', pos: [x - 0.015, 0.52, dz] }), [0.1, 0, 0]);
  }
  for (const [y, dz] of [[0.7, -0.28], [0.7, 0.28], [0.85, -0.28], [0.85, 0.28]]) put('21', boulon(S, 0.3125, 0.75, [xa, y, dz], 'x'), [0.25, 0, 0]);
  for (const dz of [-0.28, 0.28]) put('20', S.washer(0.26 * IN, 0.17 * IN, 0.08 * IN, VIS, { axis: 'x', pos: [x - 0.015, 0.7, dz] }), [0.1, 0, 0]);
  for (const y of [0.31, 0.35]) {
    put('6', boulon(S, 0.375, 1.25, [xa, y, 0.12], 'x'), [0.3, 0, 0]);
    put('7', boulon(S, 0.375, 1.5, [xa, y, 0.16], 'x'), [0.3, 0, 0]);
  }
  for (const dz of [0.12, 0.16]) for (const y of [0.31, 0.35]) {
    put('11', rondelle(S, 0.375, [x + 0.002, y, dz], 'x'), [0.27, 0, 0]);
    put('11', rondelle(S, 0.375, [x - 0.052, y, dz], 'x'), [0.12, 0, 0]);
  }
  for (const dz of [0.12, 0.16]) for (const y of [0.31, 0.35]) put('17', ecrou(S, 0.375, [x - 0.06, y, dz], 'x'), [0.1, 0, 0]);
  for (const dz of [-0.05, 0.05]) {
    put('8', boulon(S, 0.5, 1.75, [xa, 0.2, dz], 'x'), [0.3, 0, 0]);
    put('12', rondelle(S, 0.5, [x + 0.002, 0.2, dz], 'x'), [0.27, 0, 0]);
    put('14', S.washer(0.45 * IN, 0.26 * IN, 0.12 * IN, VIS, { axis: 'x', pos: [x - 0.04, 0.2, dz] }), [0.1, 0, 0]);
    put('15', ecrou(S, 0.5, [x - 0.05, 0.2, dz], 'x'), [0.08, 0, 0]);
  }
  for (const dz of [-0.2, 0.2]) {
    put('9', boulon(S, 0.75, 2.75, [CH.x1 + 0.02, 0.57, dz]), [0, 0.3, 0]);
    put('13', S.washer(0.8 * IN, 0.4 * IN, 0.15 * IN, VIS, { pos: [CH.x1 + 0.02, 0.565, dz] }), [0, 0.27, 0]);
    put('13', S.washer(0.8 * IN, 0.4 * IN, 0.15 * IN, VIS, { pos: [CH.x1 + 0.02, 0.49, dz] }), [0, -0.2, 0]);
    put('16', ecrou(S, 0.75, [CH.x1 + 0.02, 0.475, dz]), [0, -0.25, 0]);
  }
  return { view: { dir: [1, 0.4, 0.5] } };
}

// ------------------------------------------------------------------ flèche (P13)

/**
 * Flèche (CX029315) : colonne verticale coulissant dans deux supports à patins d'usure (montants avant de la baie),
 * levée par le vérin de 2,50 × 1,50 × 60 po, dont le fût descend sous le plateau entre les chenilles.
 */
export function P13(api) {
  const { S } = api;
  const put = poseur(api);
  const { x, z, cote: c, y0, y1, supports } = FL;
  put('2', S.group(bx(S, x - c / 2, x + c / 2, y0, y1, z - c / 2, z + c / 2, JAUNE, 0.006),
    bx(S, x - c / 2 - 0.02, x + c / 2 + 0.02, y1 - 0.02, y1, z - c / 2 - 0.02, z + c / 2 + 0.02, JAUNE, 0.004),
    bx(S, x - 0.03, x + 0.03, y0 - 0.06, y0, z - c / 2 - 0.07, z - c / 2 + 0.01, JAUNE, 0.003)), [0.3, 0, 0]);
  put('7', bx(S, x + c / 2, x + c / 2 + 0.06, y1 - 0.25, y1 - 0.19, z - 0.05, z + 0.05, JAUNE, 0.003), [0.45, 0, 0]);
  const e = 0.03;
  supports.forEach((ys) => {
    put('4', S.group(
      bx(S, x - c / 2 - e - 0.02, x - c / 2 - e, ys - 0.13, ys + 0.13, z - c / 2 - e - 0.02, z + c / 2 + e + 0.02, JAUNE, 0.003),
      bx(S, x + c / 2 + e, x + c / 2 + e + 0.02, ys - 0.13, ys + 0.13, z - c / 2 - e - 0.02, z + c / 2 + e + 0.02, JAUNE, 0.003),
      bx(S, x - c / 2 - e, x + c / 2 + e, ys - 0.13, ys + 0.13, z - c / 2 - e - 0.02, z - c / 2 - e, JAUNE, 0.003),
      bx(S, x - c / 2 - e, x + c / 2 + e, ys - 0.13, ys + 0.13, z + c / 2 + e, z + c / 2 + e + 0.02, JAUNE, 0.003),
      bx(S, BAIE.montants[3] + 0.04, x - c / 2 - e - 0.02, ys - 0.1, ys + 0.1, -0.05, 0.05, JAUNE, 0.004),
    ), [0, 0, 0.3]);
    for (const sx of [-1, 1]) for (const dy of [-0.06, 0.06]) {
      const xx = x + sx * (c / 2 + e / 2);
      put('6', bx(S, xx - e / 2, xx + e / 2, ys + dy - 0.05, ys + dy + 0.05, z - c / 2 + 0.01, z + c / 2 - 0.01, 'cream', 0.002), [sx * 0.15, 0, 0.15]);
    }
    for (const sx of [-1, 1]) {
      const xx = x + sx * (c / 2 + e + 0.02);
      put('5', bx(S, xx - 0.004, xx + 0.004, ys - 0.11, ys + 0.11, z - 0.06, z + 0.06, SOMBRE, 0.002), [sx * 0.25, 0, 0.15]);
      put('3', bx(S, xx + sx * 0.004 - 0.006, xx + sx * 0.004 + 0.006, ys - 0.09, ys + 0.09, z - 0.05, z + 0.05, JAUNE, 0.002), [sx * 0.32, 0, 0.15]);
      for (const dy of [-0.05, 0.05]) put('13', boulon(S, 0.5, 0.75, [xx + sx * 0.012, ys + dy, z], sx > 0 ? 'x' : '-x'), [sx * 0.4, 0, 0.15]);
    }
    for (const dy of [-0.08, -0.03, 0.03, 0.08]) for (const dz of [-0.035, 0.035]) {
      put('14', boulon(S, 0.75, 2, [BAIE.montants[3] + 0.042, ys + dy, dz], 'x'), [0, 0, 0.3]);
      put('15', ecrou(S, 0.75, [BAIE.montants[3] - 0.05, ys + dy, dz], 'x'), [-0.1, 0, 0.3]);
    }
  });
  // Vérin vertical à côté de la colonne : fût ancré sous le plateau, tige à la tête de colonne.
  const xc = x, zc = z - c / 2 - 0.06, ya = 0.12, yb = y1 - 0.05;
  const cyl = S.hydCylinder(yb - ya, 2.5 * IN, { material: JAUNE, rodR: 0.75 * IN, ext: 0.12 });
  cyl.rotation.z = Math.PI / 2;
  put('1', at(S, S.group(cyl), [xc, ya, zc]), [0, 0, -0.3]);
  put('8', S.group(S.cyl(0.5 * IN, 2.63 * IN, ACIER, { axis: 'x', pos: [xc, ya, zc] })), [0.2, 0, -0.3]);
  put('8', S.group(S.cyl(0.5 * IN, 2.63 * IN, ACIER, { axis: 'x', pos: [xc, yb, zc] })), [0.2, 0, -0.3]);
  for (const yp of [ya, yb]) {
    put('9', boulon(S, 0.75, 2.75, [xc + 0.045, yp + 0.03, zc], 'x'), [0.3, 0, -0.3]);
    put('11', ecrou(S, 0.75, [xc - 0.045, yp + 0.03, zc], 'x'), [-0.1, 0, -0.3]);
    put('10', rondelle(S, 0.75, [xc + 0.043, yp + 0.03, zc], 'x'), [0.27, 0, -0.3]);
    put('10', rondelle(S, 0.75, [xc - 0.043, yp + 0.03, zc], 'x'), [-0.08, 0, -0.3]);
  }
  for (const dz of [-0.03, 0.03]) {
    put('12', boulon(S, 0.375, 0.75, [x + c / 2 + 0.061, y1 - 0.22, z + dz], 'x'), [0.55, 0, 0]);
    put('16', rondelle(S, 0.375, [x + c / 2 + 0.06, y1 - 0.22, z + dz], 'x'), [0.52, 0, 0]);
  }
  return { view: { dir: [1, 0.5, 0.8] } };
}

// ------------------------------------------------------------------ manipulateur : grue (P15 à P18) et pince (P19 à P24)

/** Repère de la grue : origine sur l'axe d'orientation, X local vers le bout de grue. */
function repereGrue(S, ...objets) {
  const g = S.group(...objets);
  const dx = GR.bout[0] - GR.x, dz = GR.bout[1] - FL.z;
  g.position.set(GR.x, 0, FL.z);
  g.rotation.y = -Math.atan2(dz, dx);
  return g;
}
/** Longueur de la grue repliée, de l'axe d'orientation au bout. */
const LG = Math.hypot(GR.bout[0] - GR.x, GR.bout[1] - FL.z);
const YB = GR.yBase + 0.23; // hauteur de l'axe des bras de grue (photos : bras à 1,7 m du sol)

/** Couronne d'orientation (CX027308) : plaque sur la flèche, couronne SE9B, plaque d'ancrage, visserie. */
export function P18(api) {
  const { S } = api;
  const put = poseur(api);
  const y0 = GR.yBase;
  put('3', bx(S, GR.x - 0.14, GR.x + 0.14, y0, y0 + 0.02, FL.z - 0.14, FL.z + 0.14, JAUNE, 0.003), [0, -0.1, 0]);
  put('2', S.group(S.cyl(0.155, 0.07, SOMBRE, { pos: [GR.x, y0 + 0.055, FL.z] }), S.cyl(0.13, 0.05, NOIR, { pos: [GR.x, y0 + 0.115, FL.z] }),
    bx(S, GR.x + 0.1, GR.x + 0.2, y0 + 0.03, y0 + 0.1, FL.z - 0.05, FL.z + 0.05, SOMBRE, 0.006), S.cyl(0.035, 0.09, NOIR, { axis: 'x', pos: [GR.x + 0.24, y0 + 0.065, FL.z] })), [0, 0.1, 0]);
  put('4', bx(S, GR.x - 0.13, GR.x + 0.13, y0 + 0.14, y0 + 0.165, FL.z - 0.13, FL.z + 0.13, JAUNE, 0.003), [0, 0.3, 0]);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    put('1', S.bolt(0.012, 0.04, VIS, { pos: [GR.x + Math.cos(a) * 0.118, y0 + 0.166, FL.z + Math.sin(a) * 0.118] }), [0, 0.45, 0]);
  }
  for (let i = 0; i < 15; i++) {
    const a = ((i + 0.5) / 15) * Math.PI * 2;
    put('5', S.bolt(0.625 * IN, 3 * IN, 'blackOxide', { head: 'socket', pos: [GR.x + Math.cos(a) * 0.14, y0 + 0.021, FL.z + Math.sin(a) * 0.14] }), [0, -0.3, 0]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    put('6', S.washer(0.45 * IN, 0.26 * IN, 0.1 * IN, VIS, { pos: [GR.x + Math.cos(a) * 0.118, y0 + 0.166, FL.z + Math.sin(a) * 0.118] }), [0, 0.4, 0]);
    put('7', S.washer(0.55 * IN, 0.33 * IN, 0.1 * IN, VIS, { pos: [GR.x + Math.cos(a + 0.2) * 0.14, y0 + 0.022, FL.z + Math.sin(a + 0.2) * 0.14] }), [0, -0.25, 0]);
  }
  return { view: { dir: [0.8, 0.8, 1] } };
}

/** Grue Hiab (CP000150) : bras intérieur sur colonne, rallonges I et II, axes, attaches, patins. */
export function P16(api) {
  const { S } = api;
  const put = poseur(api);
  const yc = GR.yBase + 0.165;
  // Bras intérieur avec sa colonne (le bras inclut l'axe CX021881).
  put('1', repereGrue(S,
    bx(S, -0.1, 0.1, yc, YB, -0.08, 0.08, BRAS, 0.008),
    at(S, S.hydCylinder(0.5, 0.07, { material: BLEU, ext: 0.25 }), [-0.08, YB + 0.11, 0]),
    bx(S, -0.12, LG - 0.55, YB - 0.08, YB + 0.08, -0.075, 0.075, BRAS, 0.01),
    bx(S, -0.16, -0.08, YB - 0.09, YB + 0.03, -0.085, 0.085, BRAS, 0.006)), [0, 0.3, 0]);
  put('2', repereGrue(S, bx(S, LG - 0.75, LG - 0.25, YB - 0.064, YB + 0.064, -0.062, 0.062, BRAS, 0.008)), [0, 0.5, 0]);
  put('3', repereGrue(S, bx(S, LG - 0.5, LG - 0.02, YB - 0.05, YB + 0.05, -0.048, 0.048, BRAS, 0.006),
    bx(S, LG - 0.05, LG + 0.02, YB - 0.06, YB + 0.04, -0.045, 0.045, BRAS, 0.004)), [0, 0.7, 0]);
  // Axes : CX021881 (pied du bras, à la colonne) et CP000543 (bout de grue).
  put('5', repereGrue(S, S.cyl(0.02, 0.2, ACIER, { axis: 'z', pos: [-0.12, YB - 0.03, 0] })), [0, 0.3, 0.3]);
  put('6', repereGrue(S, S.cyl(0.016, 0.12, ACIER, { axis: 'z', pos: [LG, YB - 0.04, 0] })), [0, 0.7, 0.3]);
  for (const s of [-1, 1]) {
    put('7', repereGrue(S, bx(S, -0.14, -0.1, YB - 0.05, YB - 0.01, s * 0.1 - 0.008, s * 0.1 + 0.008, SOMBRE, 0.002)), [0, 0.3, s * 0.35]);
    put('9', repereGrue(S, bx(S, LG - 0.02, LG + 0.02, YB - 0.06, YB - 0.02, s * 0.06 - 0.006, s * 0.06 + 0.006, SOMBRE, 0.002)), [0, 0.7, s * 0.35]);
    for (const dy of [-0.045, -0.015]) put('8', repereGrue(S, S.bolt(0.008, 0.012, VIS, { axis: s > 0 ? 'z' : '-z', pos: [-0.12, YB + dy, s * 0.108] })), [0, 0.3, s * 0.45]);
    for (const dx of [-0.01, 0.01]) put('10', repereGrue(S, S.bolt(0.006, 0.012, VIS, { axis: s > 0 ? 'z' : '-z', pos: [LG + dx, YB - 0.025, s * 0.066] })), [0, 0.7, s * 0.45]);
    for (const dx of [-0.01, 0.01]) put('11', repereGrue(S, S.washer(0.007, 0.0035, 0.0015, VIS, { axis: 'z', pos: [LG + dx, YB - 0.025, s * 0.067] })), [0, 0.7, s * 0.42]);
    put('12', repereGrue(S, bx(S, -0.11, -0.09, YB - 0.05, YB - 0.01, s * 0.092 - 0.00025, s * 0.092 + 0.00025, 'brass', 0)), [0, 0.3, s * 0.3]);
    put('12', repereGrue(S, bx(S, -0.13, -0.11, YB - 0.05, YB - 0.01, s * 0.092 - 0.0005, s * 0.092 + 0.0005, 'brass', 0)), [0, 0.3, s * 0.3]);
  }
  // Butées de rallonge (deux), patins de glissement (quatre) et cales.
  put('13', repereGrue(S, bx(S, LG - 0.73, LG - 0.71, YB + 0.05, YB + 0.065, -0.02, 0.02, SOMBRE, 0.002)), [0, 0.6, 0]);
  put('13', repereGrue(S, bx(S, LG - 0.48, LG - 0.46, YB + 0.037, YB + 0.05, -0.02, 0.02, SOMBRE, 0.002)), [0, 0.8, 0]);
  const patins = [[LG - 0.57, 0.065], [LG - 0.57, -0.065], [LG - 0.27, 0.05], [LG - 0.27, -0.05]];
  patins.forEach(([px, py]) => {
    put('18', repereGrue(S, bx(S, px - 0.03, px + 0.03, YB + py - 0.006, YB + py + 0.006, -0.03, 0.03, 'cream', 0.002)), [0, 0.5 + 0.3 * Math.sign(py) * 0, 0.2]);
    put('19', repereGrue(S, bx(S, px - 0.025, px + 0.025, YB + py + Math.sign(py) * 0.007, YB + py + Math.sign(py) * 0.008, -0.025, 0.025, 'brass', 0)), [0, 0.55, 0.25]);
    put('19', repereGrue(S, bx(S, px - 0.025, px + 0.025, YB + py + Math.sign(py) * 0.009, YB + py + Math.sign(py) * 0.011, -0.025, 0.025, 'brass', 0)), [0, 0.6, 0.25]);
  });
  for (const s of [-1, 1]) {
    put('20', repereGrue(S, S.bolt(0.008, 0.022, VIS, { axis: s > 0 ? 'z' : '-z', pos: [LG - 0.72, YB + 0.058, s * 0.051] })), [0, 0.6, s * 0.2]);
    put('21', repereGrue(S, S.bolt(0.008, 0.016, VIS, { axis: s > 0 ? 'z' : '-z', pos: [LG - 0.47, YB + 0.043, s * 0.038] })), [0, 0.8, s * 0.2]);
  }
  return { view: { dir: [0.4, 0.7, 1] } };
}

/** Patins d'usure de remplacement de la grue (CX007146) : glissières, retenues, vis M16 et écrous à embase. */
export function P17(api) {
  const { S } = api;
  const put = poseur(api);
  [[LG - 0.25, 0.05], [LG - 0.25, -0.05], [LG - 0.55, 0.065], [LG - 0.55, -0.065]].forEach(([px, py], i) => {
    const sy = Math.sign(py);
    put('3', repereGrue(S, bx(S, px - 0.035, px + 0.035, YB + py - 0.004 * sy, YB + py + 0.004 * sy, -0.035, 0.035, 'cream', 0.002)), [0, sy * 0.15, 0.2]);
    put('4', repereGrue(S, bx(S, px - 0.045, px + 0.045, YB + py + sy * 0.005, YB + py + sy * 0.011, -0.045, 0.045, SOMBRE, 0.002)), [0, sy * 0.22, 0.2]);
    put('1', repereGrue(S, S.bolt(0.016, 0.035, VIS, { axis: 'z', pos: [px, YB + py + sy * 0.008, 0.06 + (i % 2) * 0.001] })), [0, sy * 0.25, 0.35]);
    put('2', repereGrue(S, S.nut(0.024, 0.014, VIS, { axis: 'z', pos: [px, YB + py + sy * 0.008, -0.055] })), [0, sy * 0.25, -0.3]);
  });
  return { view: { dir: [0.4, 0.6, 1] } };
}

/** Grue montée (CX027307) : grue, couronne, plaques, axe, porte-boyaux, phare de travail, chaîne, visserie. */
export function P15(api) {
  const { S } = api;
  const put = poseur(api);
  put('10', api.sub('P18'), [0, -0.2, 0]);
  put('2', api.sub('P16'), [0, 0.3, 0]);
  put('6', api.sub('P17'), [0, 0.55, 0.3]);
  // Plaque de fixation de la pince sous le bout de grue, plaque pliée (capot de la colonne).
  put('5', repereGrue(S, bx(S, LG - 0.06, LG + 0.06, YB - 0.075, YB - 0.06, -0.05, 0.05, JAUNE, 0.003)), [0, 0.5, 0]);
  put('7', repereGrue(S, bx(S, -0.16, 0.12, YB + 0.065, YB + 0.075, -0.09, 0.09, JAUNE, 0.003), bx(S, 0.11, 0.12, YB - 0.06, YB + 0.075, -0.09, 0.09, JAUNE, 0.003)), [0, 0.45, 0]);
  // Axe CX021881 (déjà au bras intérieur : repère 5 de la grue) et deux plaques d'axe.
  put('8', repereGrue(S, S.cyl(0.02, 0.025, ACIER, { axis: 'z', pos: [-0.12, YB - 0.03, 0.115] })), [0, 0.35, 0.4]);
  for (const s of [-1, 1]) put('9', repereGrue(S, bx(S, -0.15, -0.09, YB - 0.06, YB, s * 0.112 - 0.003, s * 0.112 + 0.003, JAUNE, 0.002)), [0, 0.3, s * 0.5]);
  // Deux porte-boyaux, dix colliers 3/4 et deux colliers de 2 1/2 po le long des bras.
  for (const xg of [0.2, LG - 0.65]) put('11', repereGrue(S, bx(S, xg - 0.015, xg + 0.015, YB + 0.065, YB + 0.115, 0.03, 0.09, JAUNE, 0.002), S.ring(0.044, 0.036, 0.02, JAUNE, { axis: 'x', pos: [xg, YB + 0.153, 0.06] })), [0, 0.35, 0.2]);
  reparti(0.28, LG - 0.3, 5).forEach((xg) => {
    for (const dz of [-0.013, 0.013]) put('4', repereGrue(S, S.torus(0.0125, 0.0025, VIS, { axis: 'x', pos: [xg, YB + 0.14, 0.06 + dz] })), [0, 0.4, 0.25]);
  });
  for (const xg of [0.35, LG - 0.8]) put('3', repereGrue(S, S.torus(0.034, 0.003, VIS, { axis: 'x', pos: [xg, YB + 0.153, 0.06] })), [0, 0.45, 0.3]);
  // Phare de travail : support soudé et monture.
  put('12', repereGrue(S, bx(S, 0.12, 0.2, YB + 0.065, YB + 0.08, -0.09, -0.03, JAUNE, 0.002)), [0, 0.4, -0.25]);
  put('13', repereGrue(S, bx(S, 0.15, 0.17, YB + 0.08, YB + 0.13, -0.07, -0.05, JAUNE, 0.002)), [0, 0.5, -0.25]);
  put('1', repereGrue(S, S.bolt(0.008, 0.016, VIS, { pos: [0.16, YB + 0.132, -0.06] })), [0, 0.6, -0.25]);
  // Deux maillons droits 4/0 (chaîne de retenue de la pince), deux vis 5/16 et rondelles.
  for (const k of [0, 1]) put('14', repereGrue(S, S.torus(0.016, 0.004, 'zinc', { axis: k ? 'x' : 'z', pos: [LG + 0.03, YB - 0.09 - k * 0.025, 0] })), [0.1, 0.3, 0.2]);
  for (const s of [-1, 1]) {
    put('15', repereGrue(S, S.bolt(0.3125 * IN, 1.375 * IN, VIS, { axis: s > 0 ? 'z' : '-z', pos: [LG, YB - 0.068, s * 0.052] })), [0, 0.5, s * 0.25]);
    put('16', repereGrue(S, S.washer(0.007, 0.004, 0.002, VIS, { axis: 'z', pos: [LG, YB - 0.068, s * 0.051] })), [0, 0.5, s * 0.22]);
  }
  return { view: { dir: [0.4, 0.7, 1] } };
}

/** Pince : repère local, origine sur l'axe du rotateur au bout de grue, mâchoire le long de X machine. */
function reperePince(S, ...objets) {
  const g = S.group(...objets);
  g.position.set(GR.bout[0], 0, GR.bout[1]);
  return g;
}
const YR = PI_.y; // haut du rotateur
const YA = YR - 0.19; // axe des actionneurs 180°
const YM = YA - 0.16; // axe de la mâchoire

/** Mâchoire fixe (CX031061) : mâchoire usinée et ses deux bagues. */
export function P23(api) {
  const { S } = api;
  const put = poseur(api);
  const prof = [[0.02, 0.05], [0.02, -0.04], [-0.02, -0.11], [-0.1, -0.13], [-0.13, -0.1], [-0.1, -0.09], [-0.04, -0.07], [-0.02, -0.02], [-0.02, 0.05]];
  const j = S.extrude(prof, 0.08, SOMBRE, { center: true });
  j.rotation.y = Math.PI / 2;
  put('1', reperePince(S, at(S, j, [0, YM, 0])), [0, 0, -0.1]);
  for (const dx of [-0.025, 0.025]) put('2', reperePince(S, S.ring(0.75 * IN, 0.625 * IN, 1.5 * IN * 0.5, 'brass', { axis: 'x', pos: [dx, YM + 0.03, 0] })), [dx * 6, 0.1, 0]);
  return { view: { dir: [1, 0.4, 0.3] } };
}

/** Mâchoire mobile (CX031806) : mécano-soudure. */
export function P24(api) {
  const { S } = api;
  const put = poseur(api);
  const prof = [[-0.02, 0.05], [-0.02, -0.04], [0.02, -0.11], [0.1, -0.13], [0.13, -0.1], [0.1, -0.09], [0.04, -0.07], [0.02, -0.02], [0.02, 0.05]];
  const j = S.extrude(prof, 0.07, JAUNE, { center: true });
  j.rotation.y = Math.PI / 2;
  put('1', reperePince(S, at(S, j, [0, YM, 0.0])), [0, 0, 0.1]);
  return { view: { dir: [1, 0.4, -0.3] } };
}

/** Mâchoire de pince (CX031060) : mâchoires fixe et mobile, vérin 1,75 × 2,5 po, axes, garnitures, graisseurs. */
export function P22(api) {
  const { S } = api;
  const put = poseur(api);
  put('12', api.sub('P23'), [0, 0, -0.12]);
  put('13', api.sub('P24'), [0, 0, 0.12]);
  // Garnitures de serrage haute et basse (côté mâchoire fixe).
  put('11', reperePince(S, bx(S, -0.035, 0.035, YM - 0.07, YM - 0.06, -0.06, -0.025, 'cream', 0.002)), [0, 0.1, -0.2]);
  put('10', reperePince(S, bx(S, -0.035, 0.035, YM - 0.125, YM - 0.115, -0.1, -0.06, 'cream', 0.002)), [0, -0.1, -0.2]);
  // Vérin de mâchoire au-dessus, entre l'oreille fixe et la mâchoire mobile.
  const v = S.hydCylinder(0.13, 1.75 * IN, { material: SOMBRE, ext: 0.3 });
  v.rotation.y = Math.PI / 2;
  put('1', reperePince(S, at(S, S.group(v), [0, YM + 0.08, 0.07])), [0, 0.15, 0]);
  // Axes : pied du vérin, tête du vérin (Ø 1,00) et articulation de la mâchoire (Ø 1,25).
  put('7', reperePince(S, S.cyl(0.5 * IN, 4.13 * IN, ACIER, { axis: 'x', pos: [0, YM + 0.08, 0.07] })), [0.15, 0.15, 0]);
  put('8', reperePince(S, S.cyl(0.5 * IN, 5.47 * IN, ACIER, { axis: 'x', pos: [0, YM + 0.08, -0.06] })), [0.2, 0.15, 0]);
  put('9', reperePince(S, S.cyl(0.625 * IN, 5.47 * IN, ACIER, { axis: 'x', pos: [0, YM + 0.03, 0] })), [0.25, 0, 0]);
  // Rondelles de butée : quatre de 1 1/4 × 1/16, deux de 1 1/4 × 1/8, quatre de 1 × 1/16.
  for (const dx of [-0.045, -0.042, 0.042, 0.045]) put('4', reperePince(S, S.washer(0.9 * IN, 0.64 * IN, IN / 16, 'brass', { axis: 'x', pos: [dx, YM + 0.03, 0] })), [dx * 5, 0, 0]);
  for (const dx of [-0.048, 0.048]) put('5', reperePince(S, S.washer(0.9 * IN, 0.64 * IN, IN / 8, 'brass', { axis: 'x', pos: [dx, YM + 0.03, 0] })), [dx * 6, 0, 0]);
  for (const [dx, z] of [[-0.03, 0.07], [0.03, 0.07], [-0.03, -0.06], [0.03, -0.06]]) put('6', reperePince(S, S.washer(0.75 * IN, 0.52 * IN, IN / 16, 'brass', { axis: 'x', pos: [dx, YM + 0.08, z] })), [dx * 5, 0.15, 0]);
  // Graisseurs : deux coudés à 90° (axes de vérin), un droit (articulation).
  for (const z of [0.07, -0.06]) put('2', reperePince(S, S.fitting(0.004, 0.012, 'brass', { elbow: true, pos: [0.06, YM + 0.08, z] })), [0.2, 0.2, 0]);
  put('3', reperePince(S, S.fitting(0.004, 0.014, 'brass', { axis: 'x', pos: [0.075, YM + 0.03, 0] })), [0.25, 0, 0]);
  // Vis 3/8 (garnitures) et 1/2 (mâchoire fixe sur ses supports), rondelles.
  for (const dx of [-0.02, 0, 0.02]) {
    put('14', reperePince(S, S.bolt(0.375 * IN, 0.75 * IN, VIS, { axis: '-z', pos: [dx, YM - 0.065, -0.068] })), [0, 0.1, -0.3]);
    put('16', reperePince(S, S.washer(0.4 * IN, 0.2 * IN, 0.08 * IN, VIS, { axis: 'z', pos: [dx, YM - 0.065, -0.066] })), [0, 0.1, -0.27]);
  }
  for (const dx of [-0.03, -0.01, 0.01, 0.03]) for (const s of [-1, 1]) {
    put('15', reperePince(S, S.bolt(0.5 * IN, 1.25 * IN, VIS, { pos: [dx, YM + 0.052, s * 0.015] })), [0, 0.3, 0]);
    put('17', reperePince(S, S.washer(0.5 * IN, 0.26 * IN, 0.1 * IN, VIS, { pos: [dx, YM + 0.05, s * 0.015] })), [0, 0.27, 0]);
  }
  return { view: { dir: [1, 0.5, 0.6] } };
}

/** Pince à tiges (CX030974) : rotateur 360°, deux actionneurs 180° sur leurs supports, mâchoire, tubes, garde. */
export function P19(api) {
  const { S } = api;
  const put = poseur(api);
  // Rotateur 360° à axe vertical, sous la plaque de fixation de la grue.
  put('2', reperePince(S, S.cyl(0.055, 0.14, SOMBRE, { pos: [0, YR - 0.07, 0] }), S.cyl(0.07, 0.02, SOMBRE, { pos: [0, YR - 0.01, 0] }), S.cyl(0.07, 0.02, SOMBRE, { pos: [0, YR - 0.13, 0] })), [0, 0.3, 0]);
  // Deux supports d'actionneur soudés et deux actionneurs 180° à axe horizontal (le long de X).
  for (const s of [-1, 1]) {
    put('6', reperePince(S, bx(S, s * 0.05 - 0.008, s * 0.05 + 0.008, YA - 0.06, YR - 0.14, -0.08, 0.08, JAUNE, 0.002)), [s * 0.2, 0.15, 0]);
    put('1', reperePince(S, S.cyl(0.045, 0.1, SOMBRE, { axis: 'x', pos: [s * 0.11, YA, 0] }), S.cyl(0.05, 0.015, SOMBRE, { axis: 'x', pos: [s * 0.165, YA, 0] })), [s * 0.3, 0.1, 0]);
    put('3', reperePince(S, S.group(S.nut(1.1 * IN, 0.6 * IN, VIS, { axis: 'x', pos: [s * 0.18, YA, 0] }), S.ball(0.4 * IN, VIS, { pos: [s * 0.19, YA, 0] }))), [s * 0.45, 0.1, 0]);
    put('4', reperePince(S, S.cyl(0.02, 0.12, JAUNE, { pos: [s * 0.05, YA - 0.09, 0.06] })), [s * 0.25, 0, 0.15]);
  }
  put('5', api.sub('P22'), [0, -0.3, 0]);
  // Garde au-dessus de la mâchoire.
  put('7', reperePince(S, bx(S, -0.09, 0.09, YA - 0.06, YA - 0.05, -0.1, 0.1, JAUNE, 0.002)), [0, -0.05, 0.25]);
  // Visserie : 2 vis 1/4 (garde), 32 vis 3/8 (actionneurs sur supports), 8 vis 3/8 (rotateur), 2 vis 3/4 × 10,50 (traversantes), 8 vis 3/4 × 3,25 et écrous.
  for (const s of [-1, 1]) {
    put('8', reperePince(S, S.bolt(0.25 * IN, 2 * IN, VIS, { pos: [s * 0.08, YA - 0.049, 0.09] })), [0, 0.1, 0.3]);
    put('13', reperePince(S, S.washer(0.27 * IN, 0.14 * IN, 0.06 * IN, VIS, { pos: [s * 0.08, YA - 0.05, 0.09] })), [0, 0.08, 0.3]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const p = [s * 0.06, YA + Math.cos(a) * 0.038, Math.sin(a) * 0.038];
    put('9', reperePince(S, S.bolt(0.375 * IN, 1 * IN, VIS, { axis: s > 0 ? '-x' : 'x', pos: p })), [s * 0.35, 0.1, 0]);
    put('14', reperePince(S, S.washer(0.4 * IN, 0.2 * IN, 0.08 * IN, VIS, { axis: 'x', pos: [p[0] - s * 0.001, p[1], p[2]] })), [s * 0.33, 0.1, 0]);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = [Math.cos(a) * 0.055, YR + 0.002, Math.sin(a) * 0.055];
    put('10', reperePince(S, S.bolt(0.375 * IN, 1.25 * IN, VIS, { pos: p })), [0, 0.45, 0]);
    put('14', reperePince(S, S.washer(0.4 * IN, 0.2 * IN, 0.08 * IN, VIS, { pos: [p[0], YR + 0.001, p[2]] })), [0, 0.42, 0]);
  }
  for (const z of [-0.06, 0.06]) {
    put('11', reperePince(S, S.bolt(0.75 * IN, 10.5 * IN, VIS, { axis: 'x', pos: [-0.14, YA - 0.08, z] })), [-0.3, 0, 0]);
    put('15', reperePince(S, S.washer(0.8 * IN, 0.4 * IN, 0.15 * IN, VIS, { axis: 'x', pos: [-0.142, YA - 0.08, z] })), [-0.28, 0, 0]);
    put('15', reperePince(S, S.washer(0.8 * IN, 0.4 * IN, 0.15 * IN, VIS, { axis: 'x', pos: [0.124, YA - 0.08, z] })), [0.28, 0, 0]);
  }
  for (const s of [-1, 1]) for (const z of [-0.06, -0.02, 0.02, 0.06]) {
    put('12', reperePince(S, S.bolt(0.75 * IN, 3.25 * IN, VIS, { pos: [s * 0.05, YR - 0.139, z] })), [s * 0.1, 0.3, 0]);
    put('15', reperePince(S, S.washer(0.8 * IN, 0.4 * IN, 0.15 * IN, VIS, { pos: [s * 0.05, YR - 0.14, z] })), [s * 0.1, 0.27, 0]);
    put('16', reperePince(S, S.nut(1.1 * IN, 0.65 * IN, VIS, { pos: [s * 0.05, YR - 0.22, z] })), [s * 0.1, 0.05, 0]);
    put('15', reperePince(S, S.washer(0.8 * IN, 0.4 * IN, 0.15 * IN, VIS, { pos: [s * 0.05, YR - 0.205, z] })), [s * 0.1, 0.08, 0]);
  }
  return { view: { dir: [1, 0.5, 0.8] } };
}

/** Manipulateur de tiges (CX031808) : grue montée et pince. */
export function P14(api) {
  api.part('1', api.sub('P15'), [0, 0.25, 0]);
  api.part('2', api.sub('P19'), [0, -0.25, 0]);
  return { view: { dir: [0.6, 0.6, 1] } };
}

// ------------------------------------------------------------------ hydraulique (P25 à P27)

/** Réservoir hydraulique de 8 gal (CP000166), à l'avant gauche du module arrière. */
const RES = { x0: -0.47, x1: -0.19, y0: 0.68, y1: 1.02, z0: -0.55, z1: -0.2 };
export function P26(api) {
  const { S } = api;
  const put = poseur(api);
  const R = RES;
  put('1', bx(S, R.x0, R.x1, R.y0, R.y1, R.z0, R.z1, JAUNE, 0.008), [0, -0.1, 0]);
  put('2', bx(S, R.x0, R.x1, R.y1, R.y1 + 0.003, R.z0, R.z1, NOIR, 0.001), [0, 0.12, 0]);
  put('5', bx(S, R.x0 - 0.01, R.x1 + 0.01, R.y1 + 0.003, R.y1 + 0.013, R.z0 - 0.01, R.z1 + 0.01, JAUNE, 0.003), [0, 0.22, 0]);
  put('3', S.group(S.cyl(0.5 * IN, 0.15, ACIER, { axis: 'x', pos: [R.x1 + 0.07, 0.72, -0.38] })), [0.2, 0, 0]);
  put('4', S.group(S.cyl(0.03, 0.02, 'glass', { axis: 'z', pos: [-0.33, 0.85, R.z0 - 0.01] }), S.ring(0.035, 0.025, 0.012, ACIER, { axis: 'z', pos: [-0.33, 0.85, R.z0 - 0.012] })), [0, 0, -0.2]);
  const pts = [];
  for (const x of [R.x0 + 0.02, (R.x0 + R.x1) / 2 - 0.05, (R.x0 + R.x1) / 2 + 0.05, R.x1 - 0.02]) for (const z of [R.z0 + 0.02, R.z1 - 0.02]) pts.push([x, R.y1 + 0.014, z]);
  pts.forEach((p) => {
    put('7', boulon(S, 0.375, 2.25, [p[0], p[1] + 0.002, p[2]]), [0, 0.35, 0]);
    put('6', rondelle(S, 0.375, p), [0, 0.3, 0]);
  });
  return { view: { dir: [0.6, 0.7, -1] } };
}

/** Filtre haute pression Argo (CX001670). */
const FHP = [-0.26, 0.85, 0.5];
export function P27(api) {
  const { S } = api;
  const put = poseur(api);
  const p = FHP;
  put('1', S.group(S.cyl(0.04, 0.18, 'grey', { pos: [p[0], p[1] - 0.04, p[2]] }), bx(S, p[0] - 0.05, p[0] + 0.05, p[1] + 0.05, p[1] + 0.1, p[2] - 0.05, p[2] + 0.05, 'castAlu', 0.004)), [0, -0.1, 0]);
  put('2', S.ring(0.034, 0.03, 0.003, 'cream', { pos: [p[0], p[1] + 0.04, p[2]] }), [0, 0.1, 0.1]);
  put('3', S.torus(0.034, 0.002, NOIR, { pos: [p[0], p[1] + 0.045, p[2]] }), [0, 0.15, 0.1]);
  put('4', S.group(S.shell(0.028, 0.012, 0.15, 'cream', { pos: [p[0], p[1] - 0.04, p[2]] })), [0, -0.3, 0.2]);
  put('5', S.group(S.cyl(0.012, 0.03, 'lampRed', { pos: [p[0], p[1] + 0.115, p[2]] })), [0, 0.25, 0]);
  put('6', S.torus(0.012, 0.0015, NOIR, { pos: [p[0], p[1] + 0.1, p[2]] }), [0, 0.2, 0]);
  return { view: { dir: [0.6, 0.5, 1] } };
}

/** Composants du schéma hydraulique (CX026268) à leur place sur la machine. */
export function P25(api) {
  const { S } = api;
  const put = poseur(api);
  // Pompe 74 cm³ au volant du moteur, accumulateur à côté.
  put('1', S.group(S.cyl(0.07, 0.16, SOMBRE, { axis: 'x', pos: [-0.56, 0.88, 0.3] }), bx(S, -0.66, -0.63, 0.8, 0.96, 0.22, 0.38, SOMBRE, 0.004)), [0.3, 0, 0]);
  put('3', S.group(S.cyl(0.05, 0.26, 'blue', { pos: [-0.25, 0.82, 0.33] }), S.ball(0.05, 'blue', { pos: [-0.25, 0.95, 0.33] })), [0, 0.2, 0.3]);
  // Distributeur de translation à 6 leviers, sur le haut du mur avant de la plateforme (leviers vers l'opérateur).
  const vt = S.valveBank(6, { sw: 0.05, h: 0.13, d: 0.11 });
  vt.rotation.y = Math.PI / 2;
  put('4', at(S, S.group(vt), [PLAT.x1 - 0.06, CF.y1 - 0.02, -0.31]), [-0.3, 0.2, 0]);
  // Distributeur Hiab à 7 sections, derrière la plaque du support de valves à l'avant.
  const vg = S.valveBank(7, { sw: 0.045, h: 0.12, d: 0.1 });
  vg.rotation.y = Math.PI / 2;
  put('5', at(S, S.group(vg), [CH.x1 - 0.06, 0.78, 0]), [0.3, 0.1, 0]);
  // Clapets à cartouche sur la face intérieure du panneau avant du module.
  const bloc = (x, y, z, w = 0.05) => bx(S, x - 0.025, x + 0.025, y - 0.025, y + 0.025, z - w / 2, z + w / 2, 'castAlu', 0.003);
  const cart = (z) => S.group(bloc(-0.2, 1.18, z, 0.045), S.cyl(0.012, 0.05, ACIER, { axis: 'x', pos: [-0.25, 1.18, z] }));
  const zc = reparti(0.04, 0.5, 7);
  put('6', cart(zc[0]), [-0.3, 0.2, 0]);
  put('7', S.group(S.cyl(0.012, 0.03, 'brass', { axis: 'x', pos: [-0.46, 0.88, 0.3] })), [0.1, 0.15, 0]);
  put('8', S.group(S.cyl(0.012, 0.08, ACIER, { pos: [-0.25, RES.y1 + 0.05, -0.25] }), S.cyl(0.02, 0.025, NOIR, { pos: [-0.25, RES.y1 + 0.03, -0.25] })), [0, 0.3, 0]);
  for (const z of [0.25, 0.42]) put('9', bx(S, -0.19, -0.17, 1.05, 1.1, z - 0.025, z + 0.025, JAUNE, 0.002), [0.1, 0.1, 0]);
  put('11', cart(zc[1]), [-0.3, 0.2, 0]);
  put('12', api.sub('P26'), [0, 0.1, -0.35]);
  put('13', S.group(bx(S, -0.38, -0.3, RES.y1 + 0.013, RES.y1 + 0.05, -0.42, -0.34, 'castAlu', 0.004)), [0, 0.4, 0]);
  put('14', S.filterCanister(0.035, 0.12, 'blue', { head: 'castAlu' }), [0, 0.5, 0]).position.set(-0.34, RES.y1 + 0.11, -0.38);
  // Refroidisseur d'huile : grand caisson rouge à l'arrière droit, grille ronde du ventilateur (photo arrière).
  const ref = S.group(bx(S, CF.x0 - 0.02, -1.2, CH.y1 + 0.085, CF.y1 - 0.004, 0.03, CF.z, ROUGE, 0.018), grilleVentilateur(0.46, [CF.x0 - 0.0215, 1.07, 0.325], -Math.PI / 2),
    bx(S, CF.x0 - 0.008, -1.2, CH.y1, CH.y1 + 0.078, 0.03, CF.z - 0.003, ROUGE, 0.004), bx(S, CF.x0 - 0.028, -1.2, CH.y1 - 0.012, CH.y1, 0.03, CF.z + 0.012, CHASSIS, 0.002), S.cyl(0.02, 0.01, ACIER, { axis: 'x', pos: [CF.x0 - 0.012, CH.y1 + 0.04, 0.3] }));
  const vr = [];
  for (const y of [CH.y1 + 0.115, 1.06, CF.y1 - 0.035]) for (const z of [0.06, CF.z - 0.03]) vr.push([CF.x0 - 0.02, y, z]);
  ref.add(S.boltSet([...vr, [CF.x0 - 0.02, CF.y1 - 0.035, 0.325], [CF.x0 - 0.02, CH.y1 + 0.115, 0.325]], 0.3125 * IN, 0.4 * IN, VIS, { axis: '-x' }));
  put('15', ref, [-0.35, 0, 0]);
  // Raccords rapides de l'ombilical sur la cloison de raccordement (flanc droit, à l'avant).
  const yr = 0.6, zr = CH.z + 0.03;
  const rr = (x, d, male) => S.group(S.cyl(d * 0.62 * IN, (male ? 1.6 : 2.2) * IN, male ? ACIER : 'brass', { axis: 'z', pos: [x, yr, zr + 0.02] }), S.ring(d * 0.8 * IN, d * 0.5 * IN, 0.4 * IN, ACIER, { axis: 'z', pos: [x, yr, zr + 0.04] }));
  const xr = 1.05;
  put('16', rr(xr, 0.75, false), [0, 0, 0.3]);
  put('16', rr(xr + 0.07, 0.75, false), [0, 0, 0.3]);
  put('18', rr(xr + 0.14, 0.75, true), [0, 0, 0.3]);
  put('18', rr(xr + 0.21, 0.75, true), [0, 0, 0.3]);
  put('17', S.group(S.cyl(0.6 * IN, 0.8 * IN, NOIR, { axis: 'z', pos: [xr - 0.06, yr - 0.04, zr + 0.03] })), [0, 0, 0.45]);
  put('19', S.group(S.cyl(0.45 * IN, 0.8 * IN, NOIR, { axis: 'z', pos: [xr + 0.28, yr - 0.04, zr + 0.03] })), [0, 0, 0.45]);
  put('21', rr(xr + 0.28, 0.375, false), [0, 0, 0.3]);
  put('22', S.group(S.cyl(0.35 * IN, 0.6 * IN, NOIR, { axis: 'z', pos: [xr + 0.34, yr - 0.04, zr + 0.03] })), [0, 0, 0.45]);
  put('26', rr(xr + 0.32, 0.375, true), [0, 0, 0.3]);
  put('20', S.fitting(1 * IN, 2.5 * IN, ACIER, { elbow: true, pos: [-0.3, 0.72, -0.15] }), [0.15, -0.1, 0]);
  put('23', S.group(cart(zc[2]), S.cyl(0.006, 0.06, ACIER, { axis: 'x', pos: [-0.29, 1.18, zc[2]] })), [-0.3, 0.2, 0]);
  put('24', cart(zc[3]), [-0.3, 0.2, 0]);
  put('25', S.group(S.cyl(0.012, 0.06, ACIER, { pos: [-0.22, 1.24, zc[4]] }), S.cyl(0.015, 0.02, NOIR, { pos: [-0.22, 1.28, zc[4]] })), [-0.3, 0.3, 0]);
  put('27', S.group(bloc(-0.2, 1.18, zc[5]), S.cyl(0.006, 0.08, ACIER, { axis: 'x', pos: [-0.26, 1.18, zc[5]] }), S.ball(0.012, NOIR, { pos: [-0.3, 1.18, zc[5]] })), [-0.3, 0.2, 0]);
  put('28', api.sub('P27'), [0.2, 0, 0.2]);
  put('30', S.group(S.cyl(0.03, 0.04, NOIR, { pos: [-0.25, RES.y1 + 0.035, -0.47] })), [0, 0.3, 0]);
  for (const z of [0.2, 0.3, 0.4]) put('31', S.group(S.cyl(0.012, 0.04, 'brass', { axis: 'x', pos: [-0.2, 1.05, z] })), [-0.2, 0, 0]);
  put('32', cart(zc[6]), [-0.3, 0.2, 0]);
  put('33', S.group(S.cyl(0.018, 0.08, ACIER, { pos: [FL.x, FL.y1 - 0.12, -FL.cote / 2 - 0.12] })), [0.1, 0.2, -0.2]);
  put('33', S.group(S.cyl(0.018, 0.08, ACIER, { axis: 'x', pos: [CHEN.xB + 0.2, 0.45, 0] })), [0, 0.2, 0]);
  put('35', S.group(bx(S, 1.05, 1.15, CH.y1 - 0.075, CH.y1 - 0.015, 0.15, 0.45, 'castAlu', 0.004)), [0, 0.2, 0.2]); // sous le plateau
  // Boyaux ombilicaux (alimentation par la foreuse) : des raccords rapides jusqu'au sol, devant à droite.
  const pts = [[xr + 0.07, yr, zr + 0.06], [xr + 0.15, 0.4, zr + 0.18], [xr + 0.35, 0.08, zr + 0.25], [xr + 0.8, 0.03, zr + 0.1]];
  // Le reste de l'ombilical est enroulé et accroché au flanc gauche de la baie.
  put('36', S.group(S.hose(pts, 0.016), S.hose(pts.map(([a, b, c]) => [a + 0.14, b, c + 0.03]), 0.016), ombilicalEnroule(S)), [0, 0, 0.3]);
  put('37', S.fitting(0.8 * IN, 2 * IN, ACIER, { pos: [-0.25, RES.y1 + 0.08, -0.47] }), [0, 0.4, 0]);
  put('34', boyauxBras(S), [0.3, 0.3, 0]);
  return { view: { dir: [0.6, 0.7, 1] } };
}

// ------------------------------------------------------------------ boyaux du bras de tiges (P25, repères 34 et 36)

/** Faisceau gainé : boyau épais et gaine spirale noire enroulée autour (photos de face : deux faisceaux montant à la grue). */
function gaine(S, pts, r) {
  // Gaine spirale plate (photos) : large ruban enroulé presque jointif, mince fente entre deux tours.
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const L = c.getLength(), n = Math.round(L / Math.max(0.036, r * 1.45)), seg = n * 6, rad = 12, fr = c.computeFrenetFrames(seg, false);
  const pos = [], rayon = [], idx = [], P = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    c.getPointAt(i / seg, P);
    for (let j = 0; j <= rad; j++) {
      const a = (j / rad) * Math.PI * 2, f = (((i / seg) * n - j / rad) % 1 + 1) % 1;
      const k = r * (f < 0.17 ? 0.93 : 1.05), ca = Math.cos(a) * k, sa = Math.sin(a) * k, N = fr.normals[i], B = fr.binormals[i];
      pos.push(P.x + N.x * ca + B.x * sa, P.y + N.y * ca + B.y * sa, P.z + N.z * ca + B.z * sa);
      rayon.push(new THREE.Vector3().addScaledVector(N, Math.cos(a)).addScaledVector(B, Math.sin(a)));
      if (i < seg && j < rad) { const q = i * (rad + 1) + j; idx.push(q, q + 1, q + rad + 1, q + 1, q + rad + 2, q + rad + 1); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const nor = geo.attributes.normal, v = new THREE.Vector3(); // ruban plat : normales ramenées vers le rayon
  rayon.forEach((d, i) => { v.fromBufferAttribute(nor, i).multiplyScalar(0.22).add(d).normalize(); nor.setXYZ(i, v.x, v.y, v.z); });
  geo.userData.edgeAngle = 80; // pas de contours le long du ruban
  const m = S.box(0.01, 0.01, 0.01, GAINE), o = m.isMesh ? m : m.getObjectByProperty('isMesh', true);
  o.geometry = geo;
  return S.group(m, ...[0, 1].map((t) => { const q = c.getPointAt(t); return S.ball(r * 0.88, 'hose', { pos: [q.x, q.y, q.z] }); }));
}

/** Point du repère de la grue (X le long du bras vers le bout) dans le repère de la machine. */
const grue = (x, y, z) => {
  const a = -Math.atan2(GR.bout[1] - FL.z, GR.bout[0] - GR.x);
  return [GR.x + x * Math.cos(a) + z * Math.sin(a), y, FL.z - x * Math.sin(a) + z * Math.cos(a)];
};

/**
 * Trousse de boyaux du bras de tiges (CX027484) : du distributeur Hiab, deux faisceaux gainés devant la plaque en T
 * jusqu'au pied de la grue, quatre boyaux sur le dessus des bras, puis une boucle du bout de grue au rotateur et aux
 * actionneurs de la pince (photos de face et de côté).
 */
function boyauxBras(S) {
  const g = S.group();
  const yH = YB + 0.12;
  g.add(gaine(S, [[CH.x1 + 0.02, 0.62, -0.22], [CH.x1 + 0.1, 0.42, -0.4], [CH.x1 + 0.13, 0.5, -0.26], [CH.x1 + 0.1, 0.9, -0.14], [CH.x1 + 0.08, 1.14, -0.1], [FL.x + 0.12, 1.5, -0.09], [FL.x + 0.08, yH, -0.07], grue(0.02, yH + 0.03, 0.06)], 0.032));
  g.add(gaine(S, [[CH.x1 + 0.02, 0.8, 0.18], [CH.x1 + 0.03, 0.95, 0.17], [CH.x1 + 0.1, 1.0, 0.14], [CH.x1 + 0.08, 1.14, 0.1], [FL.x + 0.12, 1.5, 0.09], [FL.x + 0.08, yH, 0.07], grue(0.02, yH + 0.03, -0.06)], 0.03));
  // Quatre boyaux de 1/2 po sur le dessus des bras, une boucle au bout jusqu'à la pince.
  // Ils passent en faisceau de deux sur deux dans les porte-boyaux et les colliers du bras (P15).
  [-0.045, -0.015, 0.015, 0.045].forEach((dz, i) => {
    const zb = i < 2 ? 0.047 : 0.073, yt = YB + (i % 2 ? 0.166 : 0.14);
    g.add(S.hose([grue(0.02, yH + 0.03, (i < 2 ? -0.06 : 0.06) + (i % 2 ? 0.012 : -0.012)), grue(0.1, yt + 0.004, zb), grue(0.2, yt, zb), grue(LG * 0.5, yt, zb), grue(LG - 0.25, yt, zb), grue(LG - 0.05, yt - 0.015, (zb + dz) / 2),
      grue(LG + 0.14 + 0.02 * i, YB - 0.02, dz * 1.6), grue(LG + 0.1, YR - 0.04, dz * 2), grue(LG + (i % 2 ? 0.06 : -0.02), YA + 0.02, (i < 2 ? -1 : 1) * 0.1)], 0.011));
  });
  // Boyaux minces en guirlande sous les bras, attachés en trois points (photos de côté).
  [0, 1, 2, 3, 4].forEach((i) => {
    const z = -0.05 + i * 0.025, k = hasard(i + 3), l = 0.1 + 0.13 * k;
    g.add(S.hose([grue(-0.02, YB - 0.1, z * 1.5), grue(0.1, YB - 0.12 - l * 0.7, z * 1.7), grue(0.24, YB - 0.12 - l, z * 1.8), grue(0.4, YB - 0.13 - l * 0.45, z * 1.5), grue(0.52, YB - 0.095, z), grue(LG * 0.62, YB - 0.1 - l * 0.35, z * 1.4), grue(LG - 0.22, YB - 0.075, z)], 0.008 + 0.003 * (i % 2), { material: BOYAUX[i % 3] }));
  });
  for (const xg of [0.52, LG - 0.24]) g.add(repereGrue(S, S.ring(0.075, 0.069, 0.012, NOIR, { axis: 'x', pos: [xg, YB - 0.03, 0] })));
  return g;
}

/**
 * Ombilical de la foreuse lové et accroché aux deux crochets du flanc gauche de la baie (photo du côté gauche) : grosse
 * masse de boyaux de plusieurs grosseurs, dont trois en gaine spirale ; le haut fléchit entre les crochets, le bas pend
 * jusqu'au ras des chenilles.
 */
function ombilicalEnroule(S) {
  const g = S.group(), xa = 0.12, xb = 1.36, yh = 1.2;
  const anse = (i, r, z, ga = false) => {
    const h = (k) => hasard(i * 13 + k), n = 22, pts = [];
    const dg = 0.02 + 0.13 * h(1), dd = 0.04 + 0.17 * h(6), bas = 0.24 + 0.4 * h(2), fleche = 0.02 + 0.13 * h(3);
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * Math.PI * 2 + 0.5 * Math.PI + (h(4) - 0.5) * 1.6, c = Math.cos(t), sn = Math.sin(t);
      const a = (xb - xa) / 2 + (c > 0 ? dd : dg), x = (xa + xb) / 2 + a * Math.sign(c) * Math.abs(c) ** 0.8 + 0.02 * Math.sin(3 * t + i);
      const u = (x - (xa + xb) / 2) / ((xb - xa) / 2);
      const y = sn > 0 ? yh - 0.13 + (0.13 + r) * Math.abs(sn) ** 0.5 - fleche * Math.max(0, 1 - u * u) : yh - 0.13 - bas * Math.abs(sn) ** 0.85 * (1 + 0.28 * u * (h(5) - 0.5));
      pts.push([x, y, z - 0.014 * Math.sin(2 * t + i) + 0.012 * Math.sin(t + 2 * i)]);
    }
    g.add(ga ? gaine(S, pts, r) : S.tube(pts.slice(0, -1), r, BOYAUX[i % 3], { closed: true, ends: 'none', seg: 90, radial: 10 }));
  };
  // Boyaux nus contre la machine, gainés par-dessus, puis deux minces dehors.
  [[0.013, -0.71], [0.016, -0.735], [0.013, -0.755], [0.019, -0.765], [0.016, -0.79], [0.013, -0.815], [0.011, -0.825]].forEach(([r, z], i) => anse(i, r, z));
  [[0.031, -0.8], [0.026, -0.835], [0.029, -0.865]].forEach(([r, z], i) => anse(i + 9, r, z, true));
  [[0.011, -0.9], [0.013, -0.91]].forEach(([r, z], i) => anse(i + 20, r, z));
  // Crochets rouges : fer plat soudé au montant, replié vers le haut au bout.
  for (const x of [xa, xb]) g.add(bx(S, x - 0.02, x + 0.02, yh - 0.014, yh - 0.002, -0.93, -CH.z + 0.01, JAUNE, 0.003), bx(S, x - 0.02, x + 0.02, yh - 0.014, yh + 0.1, -0.942, -0.93, JAUNE, 0.003));
  return g;
}

// ------------------------------------------------------------------ commandes électriques (P28)

/** Boîtier d'arrêt d'urgence (CX028952) : boîte à un trou, champignon rouge sous soufflet jaune. */
function arretUrgence(S, pos, axis = 'x') {
  const g = S.group(S.box(0.09, 0.09, 0.08, 'yellow', { r: 0.006 }),
    S.cyl(0.022, 0.03, 'yellow', { axis: 'z', pos: [0, 0, 0.055] }), S.cyl(0.02, 0.02, 'fluoRed', { axis: 'z', pos: [0, 0, 0.075] }));
  const rot = { x: [0, Math.PI / 2, 0], '-x': [0, -Math.PI / 2, 0], z: null, '-z': [0, Math.PI, 0] }[axis];
  return at(S, g, pos, rot);
}

/** Commandes électriques de la vue d'ensemble (GA DA201) : panneaux, arrêts d'urgence, phares. */
export function P28(api) {
  const { S } = api;
  const put = poseur(api);
  // Six phares DEL 24 V : deux sur la tête de grue, deux sur la garde du support de valves, deux à l'arrière.
  // Boîtier noir à ailettes, glace encadrée, six lentilles en deux rangs et étrier (photos de face et de côté).
  const phare = (pos, rotY) => {
    const g = S.group(S.box(0.1, 0.1, 0.034, NOIR, { r: 0.008, pos: [0, 0, 0.004] }), S.box(0.084, 0.084, 0.003, 'gunmetal', { r: 0.001, pos: [0, 0, 0.0215] }));
    g.add(S.merged(reparti(-0.034, 0.034, 6).map((x) => S.box(0.004, 0.08, 0.016, NOIR, { pos: [x, 0, -0.02] })), NOIR));
    for (const x of [-0.026, 0, 0.026]) for (const y of [-0.019, 0.019]) g.add(S.cyl(0.0115, 0.003, 'lamp', { axis: 'z', seg: 20, pos: [x, y, 0.0242] }));
    for (const s of [-1, 1]) g.add(S.box(0.004, 0.07, 0.02, NOIR, { pos: [s * 0.053, -0.025, 0] }), S.cyl(0.006, 0.006, VIS, { axis: 'x', seg: 12, pos: [s * 0.057, 0, 0] }));
    g.add(S.box(0.11, 0.004, 0.02, NOIR, { pos: [0, -0.06, 0] }));
    return at(S, g, pos, [0, rotY, 0]);
  };
  for (const s of [-1, 1]) put('10', repereGrue(S, phare([-0.12, YB + 0.22, s * 0.12], -Math.PI / 2), S.cyl(0.008, 0.14, SOMBRE, { pos: [-0.1, YB + 0.12, s * 0.12] })), [0, 0.3, s * 0.1]);
  for (const s of [-1, 1]) put('10', phare([CH.x1 + 0.06, 1.0, s * 0.38], Math.PI / 2), [0.25, 0, 0]);
  for (const s of [-1, 1]) put('10', phare([CF.x0 + 0.03, CF.y1 + 0.06, 0.1 + s * 0.12], -Math.PI / 2), [-0.25, 0.1, 0]);
  // Trois arrêts d'urgence : haut de la plateforme, support de valves, avant droit.
  put('31', arretUrgence(S, [PLAT.x1 - 0.05, CF.y1 + 0.05, -0.55], '-x'), [-0.25, 0.1, 0]);
  put('31', arretUrgence(S, [CH.x1 + 0.1, 0.33, 0.14], 'x'), [0.25, 0, 0]);
  put('31', arretUrgence(S, [CH.x1 + 0.05, CH.y1 + 0.1, 0.5], 'x'), [0.25, 0, 0]);
  // Pupitre de télécommande (32) : sur la feuille de son support (P09) ; pas posé dans la baie, réservée aux tiges.
  // Panneau de commande du moteur (cadrans) sur le mur avant de la plateforme, son couvercle au-dessus.
  const pm = S.group(S.box(0.06, 0.2, 0.26, 'grey', { r: 0.006 }));
  for (const [y, z] of [[0.05, -0.08], [0.05, 0], [0.05, 0.08], [-0.04, -0.08], [-0.04, 0]]) pm.add(at(S, S.gauge(0.025, { axis: 'x' }), [-0.032, y, z]));
  put('33', at(S, pm, [PLAT.x1 - 0.03, CF.y1 - 0.2, -0.08]), [-0.3, 0, 0]);
  put('39', bx(S, PLAT.x1 - 0.1, PLAT.x1, CF.y1 - 0.09, CF.y1 - 0.08, -0.22, 0.02, JAUNE, 0.003), [-0.35, 0.15, 0]);
  // Panneau d'alimentation principal en inox (boîte de 20 × 16 × 6 po) au coin arrière gauche, et son auvent.
  // Photo arrière : la boîte est dans la largeur de la machine, porte vers l'arrière, contre le flanc gauche.
  const mpp = S.enclosure(16 * IN, 20 * IN, 6 * IN, 'inox');
  // Porte : plaque de description et sectionneur rotatif sur sa platine blanche (photo arrière).
  const fp = 3 * IN + 0.016;
  mpp.add(S.box(0.085, 0.034, 0.002, 'white', { pos: [0, 0.15, fp] }), S.box(0.062, 0.006, 0.0006, 'gunmetal', { pos: [0, 0.157, fp + 0.0013] }), S.box(0.05, 0.005, 0.0006, 'gunmetal', { pos: [0, 0.144, fp + 0.0013] }),
    S.box(0.062, 0.066, 0.004, 'white', { r: 0.002, pos: [0, 0.06, fp + 0.001] }), S.cyl(0.02, 0.014, 'gunmetal', { axis: 'z', pos: [0, 0.055, fp + 0.009] }), S.box(0.01, 0.036, 0.014, 'gunmetal', { r: 0.003, pos: [0, 0.055, fp + 0.02], rot: [0, 0, 0.7] }));
  put('34', at(S, S.group(mpp), [CF.x0 + 3 * IN, 1.02, -CF.z + 0.22], [0, -Math.PI / 2, 0]), [-0.3, 0, -0.1]);
  put('43', bx(S, CF.x0 - 0.02, CF.x0 + 0.17, 1.02 + 10.2 * IN, 1.02 + 10.6 * IN, -CF.z + 0.0, -CF.z + 0.44, 'inox', 0.002), [-0.3, 0.2, -0.1]);
  // Boîte de jonction du distributeur de grue, derrière la plaque avant.
  put('35', at(S, S.enclosure(0.16, 0.12, 0.08, 'grey'), [CH.x1 - 0.1, 0.4, -0.2], [0, Math.PI / 2, 0]), [0.3, 0, 0]);
  // Poste de translation (boîte à 4 boutons) sur le flanc gauche de la plateforme, tourné vers l'opérateur, et son couvercle.
  const pt = S.group(S.box(0.16, 0.2, 0.08, 'grey', { r: 0.006 }));
  for (const x of [-0.04, 0.03]) pt.add(S.cyl(0.012, 0.02, 'lampRed', { axis: 'z', pos: [x, 0.05, 0.045] }));
  pt.add(S.cyl(0.014, 0.02, NOIR, { axis: 'z', pos: [-0.04, -0.03, 0.045] }), S.cyl(0.016, 0.02, 'fluoRed', { axis: 'z', pos: [0.03, -0.03, 0.045] }));
  put('37', at(S, pt, [-1.2, CF.y1 - 0.3, -CF.z + 0.095]), [0, 0, 0.3]);
  // Trousse d'autocollants ISO (CX006274B) : « DA201 » et « SANDVIK » sur le flanc gauche (photo de côté).
  put('46', S.group(...autocollantsFlancGauche(-0.72, -0.5, 0.79, -CF.z - 0.0045)), [0, 0, -0.3]); // DA201 à 1,13 m
  // Trousse d'étiquettes ISO (CX024322) : étiquettes de mise en garde et de commande près des postes.
  put('47', S.group(
    at(S, S.nameplate(0.09, 0.06, { material: 'white' }), [CH.x1 + 0.051, 0.42, -0.06], [0, Math.PI / 2, 0]),
    at(S, S.nameplate(0.08, 0.05, { material: 'yellow' }), [PLAT.x1 - 0.007, CF.y1 - 0.34, -0.3], [0, -Math.PI / 2, 0]),
    at(S, S.nameplate(0.07, 0.05, { material: 'yellow' }), [-0.3, 1.2, CF.z + 0.002], [0, 0, 0]),
    // Tableau de charge Hiab sur le flanc droit de la colonne, au-dessus du support haut (photo du client).
    bx(S, FL.x - 0.042, FL.x + 0.042, 1.336, 1.448, FL.z + FL.cote / 2, FL.z + FL.cote / 2 + 0.0015, 'white', 0.002),
    tableauChargeHiab(0.07, 0.106, [FL.x, 1.392, FL.z + FL.cote / 2 + 0.0025], 0)), [0, 0.1, 0]);
  put('44', bx(S, -1.3, -1.1, CF.y1 - 0.19, CF.y1 - 0.18, -CF.z + 0.05, -CF.z + 0.16, JAUNE, 0.002), [0, 0.2, 0.3]);
  return { view: { dir: [-0.8, 0.6, -0.8] } };
}

// ------------------------------------------------------------------ machine complète (P01)

/**
 * DA201 complète : nomenclature mécanique (CX028808), plus les composants du schéma hydraulique (H)
 * et les commandes électriques de la vue d'ensemble (E).
 */
export function P01(api) {
  const { S } = api;
  const put = poseur(api);
  // Quatre stabilisateurs : derrière les chenilles et à l'avant, sur les flancs.
  for (const x of [-1.0, 1.36]) for (const s of [-1, 1]) put('1', stabilisateur(S, x, s * (CH.z + 0.07)), [Math.sign(x) * 0.3, 0, s * 0.3]);
  put('2', barre(S, [-0.4, CH.y0 + 0.03, -CH.z - 0.03], [0.8, CH.y0 + 0.03, -CH.z - 0.03], 0.016, 'zinc'), [0, -0.1, -0.4]);
  // Sangles : six de 8 po sur le faisceau de la grue, six de 20 po sur le faisceau de la colonne.
  for (const xg of reparti(0.24, LG - 0.27, 6)) put('3', repereGrue(S, S.torus(0.032, 0.0035, NOIR, { axis: 'x', pos: [xg, YB + 0.153, 0.06] })), [0, 0.3, 0.1]);
  // Le manchon sort du plateau dans le passage de la colonne, entre les deux bancs de tiges, et monte à la grue ; les six sangles de 20 po le serrent, à l'équerre de son tracé.
  const manchon = [[1.115, CH.y1 + 0.04, 0.09], [1.115, 0.9, 0.09], [1.13, 1.2, 0.115], [FL.x - 0.12, 1.38, 0.135], [FL.x - 0.12, 1.6, 0.12], [FL.x - 0.25, YB + 0.14, 0.06]];
  const trace = new THREE.CatmullRomCurve3(manchon.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  reparti(0.25, 0.8, 6).forEach((u) => {
    const g = S.group(S.torus(0.032, 0.004, NOIR));
    g.position.copy(trace.getPointAt(u)); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), trace.getTangentAt(u));
    put('4', S.group(g), [-0.2, 0, 0.2]);
  });
  put('5', api.sub('P03'), [0, -0.35, 0]);
  api.add(blocMoteur(S));
  put('6', api.sub('P04'), [0, 0.45, 0.2]);
  // Baie réservée aux tiges (demande du client) : coffre (7), support du pupitre (17) et support du coffre (18) retirés.
  put('8', S.group(S.cyl(0.03, 0.12, CAOUT, { pos: [FL.x, FL.y1 - 0.12, -FL.cote / 2 - 0.06] })), [0.2, 0.2, -0.3]);
  put('9', api.sub('P05'), [0, 0.3, -0.4]);
  put('10', api.sub('P06'), [-0.4, 0, 0]);
  put('11', bx(S, -1.08, -0.92, CF.y1 + 0.006, CF.y1 + 0.05, CF.z - 0.12, CF.z - 0.08, JAUNE, 0.003), [0, 0.2, 0.3]);
  put('12', api.sub('P07'), [-0.1, 0.4, 0.4]);
  put('13', S.group(S.tube([[FL.x - 0.1, FL.y1 + 0.012, 0.1], [FL.x - 0.12, FL.y1 + 0.012, 0.16], [FL.x - 0.17, FL.y1 + 0.05, 0.185], [FL.x - 0.2, FL.y1 + 0.13, 0.17], [FL.x - 0.21, FL.y1 + 0.2, 0.14]], 0.01, JAUNE, { radial: 10, endMaterial: JAUNE })), [0, 0.3, 0.2]);
  put('14', api.sub('P08'), [-0.4, -0.1, 0]);
  put('15', S.group(S.tube(arrondi([[CF.x0 - 0.018, CF.y0 + 0.05, 0.05], [CF.x0 - 0.06, CF.y0 + 0.05, -0.02], [CF.x0 - 0.06, CF.y1 - 0.08, -0.02], [CF.x0 - 0.018, CF.y1 - 0.08, 0.05]], 0.05), 0.016, VERT, { sharp: true, radial: 12 })), [-0.25, 0, 0]);
  put('16', bx(S, -1.35, -1.25, 0.5, 0.52, 0.12, 0.5, SOMBRE, 0.002), [-0.3, 0.2, 0]);
  put('19', bx(S, 1.0, 1.42, CH.y0 - 0.08, CH.y1 + 0.02, CH.z, CH.z + 0.012, JAUNE, 0.003), [0, 0, 0.3]);
  put('20', S.group(bx(S, -0.8, -0.64, 0.85, 1.01, -CF.z - 0.002, -CF.z - 0.0004, 'gunmetal', 0), bx(S, -0.765, -0.675, 0.88, 0.98, -CF.z - 0.012, -CF.z, FONTE, 0.003), bx(S, -0.76, -0.68, 0.89, 0.97, -CF.z - 0.014, -CF.z - 0.012, 'yellow', 0.002), S.box(0.02, 0.06, 0.02, 'fluoRed', { pos: [-0.72, 0.93, -CF.z - 0.022] })), [0, 0, -0.45]);
  put('21', api.sub('P10'), [0, 0.2, 0]);
  put('22', bx(S, CH.x1, CH.x1 + 0.01, CH.y1 + 0.04, CH.y1 + 0.16, 0.44, 0.56, JAUNE, 0.002), [0.25, 0, 0]);
  // Guides de cassette : quatre de chaque type, aux coins de la cassette.
  for (const x of [CAS.x0 - 0.02, CAS.x1 + 0.02]) for (const z of [CAS.z0, CAS.z1]) {
    const sz = z > -0.2 ? 1 : -1;
    put('23', bx(S, x - 0.01, x + 0.01, CH.y1, CH.y1 + 0.16, z - 0.05, z + 0.05, JAUNE, 0.002), [(x > 0.3 ? 1 : -1) * 0.15, 0.1, 0]);
    put('24', bx(S, x - 0.06, x + 0.06, CH.y1, CH.y1 + 0.01, z + sz * 0.05 - 0.01, z + sz * 0.05 + 0.01, JAUNE, 0.002), [0, 0.1, sz * 0.15]);
  }
  // Manchon de nylon : faisceau gainé du plateau jusqu'à la grue, le long de la colonne.
  put('25', S.group(S.tube(manchon, 0.03, NOIR, { radial: 16, endMaterial: 'hose' })), [0, 0.3, 0.2]);
  put('26', api.sub('P11'), [0, 0.6, -0.3]);
  // Chargement : huit tiges de 5 pi (1,5 m) dans la cassette (demande du client ; tiges du train de forage ITH).
  for (const t of tigesCassette()) put('T', t, [0, 1.0, -0.5]);
  // Garde d'échappement sur le dessus du module, autour de la sortie.
  put('27', S.group(bx(S, -0.7, -0.5, CF.y1 + 0.006, CF.y1 + 0.1, 0.42, 0.56, NOIR, 0.004), ...reparti(-0.68, -0.52, 6).map((x) => bx(S, x - 0.006, x + 0.006, CF.y1 + 0.03, CF.y1 + 0.09, 0.56, 0.563, 'charcoal', 0))), [0, 0.5, 0]);
  // Chaîne porte-boyaux le long de la colonne (côté droit).
  const maillons = reparti(0.7, 1.3, 12).map((y) => bx(S, FL.x - 0.05, FL.x + 0.05, y - 0.022, y + 0.022, FL.cote / 2 + 0.05, FL.cote / 2 + 0.11, NOIR, 0.003));
  put('28', S.group(...maillons), [0, 0, 0.3]);
  put('29', api.sub('P12'), [0.35, 0, 0]);
  put('30', api.sub('P13'), [0.3, 0.3, 0]);
  put('31', chassis(S), [0, -0.15, 0]);
  // Tôles pliées : fond de baie gauche et droit, tablier avant.
  api.add(arriere(S));
  put('32', bx(S, BAIE.x0, 1.17, CH.y1, CH.y1 + 0.006, -CH.z + 0.02, -0.0, JAUNE, 0.002), [0, 0.1, -0.2]);
  put('33', bx(S, BAIE.x0, 1.17, CH.y1, CH.y1 + 0.006, 0.0, CH.z - 0.02, JAUNE, 0.002), [0, 0.1, 0.2]);
  put('34', bx(S, 1.17, CH.x1, CH.y1, CH.y1 + 0.006, -CH.z, CH.z, JAUNE, 0.002), [0.25, 0.1, 0]);
  put('35', api.sub('P14'), [0, 0.8, 0]);
  put('H', api.sub('P25'), [0, 0.6, 0.6]);
  put('E', api.sub('P28'), [-0.4, 0.5, -0.6]);
  return { view: { dir: [1, 0.5, 1.1] } };
}

/**
 * Arrière de la machine, d'après la photo arrière (pièces sans numéro au manuel reçu) : extincteur à poudre sur la
 * tablette, bouteilles du système d'extinction sur la plateforme, faisceau de câbles sous la boîte électrique, tuyau
 * d'échappement droit qui monte du dessus du module.
 */
function arriere(S) {
  const g = S.group(), xe = PLAT.x1 - 0.09, ze = -0.115, yt = CF.y0;
  // Extincteur : corps, étiquette, colliers, tête, poignée, tuyau et cornet.
  g.add(S.lathe([[0, 0], [0.07, 0], [0.075, 0.008], [0.075, 0.3], [0.066, 0.335], [0.04, 0.36], [0.022, 0.365], [0.022, 0.38], [0, 0.38]], 'red', { seg: 36, pos: [xe, yt, ze] }));
  g.add(etiquetteExtincteur(0.0757, 0.12, [xe, yt + 0.225, ze]));
  for (const y of [0.1, 0.13]) g.add(S.ring(0.079, 0.074, 0.014, NOIR, { seg: 36, pos: [xe, yt + y, ze] }));
  g.add(S.cyl(0.013, 0.04, 'gunmetal', { pos: [xe, yt + 0.395, ze] }), S.box(0.085, 0.008, 0.018, 'red', { r: 0.002, pos: [xe - 0.02, yt + 0.425, ze] }), S.box(0.08, 0.006, 0.018, 'red', { r: 0.002, pos: [xe - 0.02, yt + 0.405, ze], rot: [0, 0, -0.18] }),
    S.tube([[xe, yt + 0.395, ze - 0.015], [xe - 0.02, yt + 0.4, ze - 0.07], [xe - 0.025, yt + 0.3, ze - 0.095], [xe - 0.02, yt + 0.12, ze - 0.088]], 0.009, CAOUT, { ends: 'none', radial: 8 }), S.cyl(0.013, 0.08, NOIR, { r2: 0.009, pos: [xe - 0.02, yt + 0.09, ze - 0.088] }));
  // Système d'extinction : bouteille d'agent (rouge) dans son berceau et bouteille de gaz beige devant.
  const xb = -1.15, zb = -0.075, yp = PLAT.y + 0.012;
  g.add(S.lathe([[0, 0], [0.072, 0], [0.075, 0.01], [0.075, 0.36], [0.05, 0.41], [0.02, 0.42], [0, 0.42]], 'red', { seg: 32, pos: [xb, yp, zb] }),
    S.lathe([[0, 0], [0.036, 0], [0.042, 0.012], [0.042, 0.3], [0.028, 0.345], [0.015, 0.355], [0.015, 0.375], [0, 0.375]], AGENT, { seg: 28, pos: [xb - 0.125, yp, zb - 0.02] }),
    S.cyl(0.014, 0.05, 'brass', { pos: [xb - 0.125, yp + 0.4, zb - 0.02] }), S.cyl(0.02, 0.018, 'umBlue', { pos: [xb - 0.125, yp + 0.434, zb - 0.02] }));
  for (const y of [0.16, 0.29]) g.add(S.ring(0.047, 0.041, 0.018, 'red', { seg: 28, pos: [xb - 0.125, yp + y, zb - 0.02] }), bx(S, xb - 0.085, xb - 0.07, yp + y - 0.009, yp + y + 0.009, zb - 0.04, zb + 0.01, 'red', 0.002));
  g.add(S.tube([[xb - 0.125, yp + 0.4, zb - 0.034], [xb - 0.12, yp + 0.38, zb - 0.09], [xb - 0.06, yp + 0.3, zb - 0.105], [xb + 0.01, yp + 0.34, zb - 0.1], [xb + 0.02, yp + 0.43, zb - 0.02]], 0.007, CAOUT, { ends: 'none', radial: 8 }));
  // Câbles : du dessous de la boîte électrique, en boucles serrées, jusque dans la cloison.
  for (let i = 0; i < 13; i++) {
    const z = -0.565 + i * 0.027, h = hasard(i + 60), x0 = -1.32 + 0.05 * (i % 2);
    g.add(S.tube([[x0, 0.775, z], [x0 - 0.005, 0.735, z], [x0 + 0.03 + 0.03 * h, 0.672 + 0.012 * (i % 3), z + 0.01 * (h - 0.5)], [-1.1, 0.69 + 0.03 * h, z + 0.02], [PLAT.x1 - 0.01, 0.74 + 0.03 * h, z + 0.03 * h]], 0.0055 + 0.0025 * (i % 3 === 0), BOYAUX[i % 3], { ends: 'none', radial: 6, seg: 22 }),
      S.cyl(0.0125, 0.02, NOIR, { seg: 10, pos: [x0, 0.762, z] }));
  }
  // Échappement : tuyau d'acier droit, un peu couché vers l'arrière, coupé en biseau.
  g.add(S.tube([[-0.62, CF.y1 + 0.02, 0.49], [-0.625, CF.y1 + 0.18, 0.49], [-0.71, 2.12, 0.47]], 0.03, FONTE, { ends: 'none', radial: 20, sharp: true }), S.ring(0.04, 0.03, 0.02, SOMBRE, { pos: [-0.622, CF.y1 + 0.1, 0.49] }),
    S.cyl(0.026, 0.002, 'gunmetal', { pos: [-0.71, 2.12, 0.47] }));
  // Marques de la grue sur les deux flancs du bras (photos de côté).
  g.add(repereGrue(S, marqueHiab(0.3, 0.05, [LG * 0.3, YB + 0.012, 0.0757], 0), marqueHiab(0.3, 0.05, [LG * 0.3, YB + 0.012, -0.0757], Math.PI)));
  return g;
}

export default { P01, P02, P03, P04, P05, P06, P07, P08, P09, P10, P11, P12, P13, P14, P15, P16, P17, P18, P19, P22, P23, P24, P25, P26, P27, P28 };
