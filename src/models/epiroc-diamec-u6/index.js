// Foreuse au diamant Epiroc Diamec Smart 6 (« U6 ») avec manipulateur de tiges RHS.
//
// Sources : manuels d'opération Diamec Smart 6 (Manipulation 4745771915, Sécurité 3756492299, Entretien 5379187979)
// et manuel du manipulateur de tiges RHS (TIS0001490.005 fr-FR, 2023 ; édition anglaise 6991 5327 01c, 2016).
// Ce sont des manuels d'opération : aucune liste de pièces, aucun plan coté de détail. Les repères sont ceux des
// figures « Composants principaux » des manuels ; les pièces visibles mais non repérées ont un repère ajouté.
//
// Publié et repris tel quel (section 9 du manuel de manipulation, châssis de glissière de 1800) : patin de
// 2 700 mm, largeur hors tout de 1 100 mm, groupe PU6E de 1 845 × 790 × 1 250 mm, alésages (78 mm à la broche A-N,
// 102 mm au porte-tige), tubes d'étai de 50 mm, rallonge de mât de 3,5 à 4,5 m, manipulateur d'environ 600 kg.
// Mesuré par le client sur la machine : axe de la tige à 56 po du plancher, glissière à plat au plus bas.
// Tout le reste est relevé sur les figures des manuels (vue de côté 9.1, vues 2.4 et 4.3) et sur les photos de la
// machine du client (couleurs, côté du capot et du manipulateur) : formes simplifiées, cotes estimées.
//
// La cage grillagée de la foreuse n'est pas modélisée (demande du client).
// Flexibles, gaines et câbles : tracés d'après les photos de la machine du client (essai en atelier et unité no 2929
// au chantier) et la chaîne porte-câbles de la figure 2.4 ; leur nombre et leur parcours exacts ne sont pas publiés.
//
// Repère : x vers l'avant (sens du forage, console murale), y vers le haut, z vers la droite de la machine.
// Le capot des vannes est à droite (+z), le manipulateur de tiges à gauche (−z). Mètres.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { picto } from './pictos.js';

const DEG = Math.PI / 180;
export const IN = 0.0254;

// ------------------------------------------------------------------ cotes (m)

export const COTE = {
  /** Publié (9.1, châssis 1800) : A longueur, B hauteur, C patin, D largeur, en transport (avec la cage). */
  transport: { A: 3.8, B: 2.1, C: 2.7, D: 1.1 },
  /** Publié (9.4, châssis 1800) : dimensions de travail. */
  travail: { A: 3.598, B: 3.598, C: 4.488, D: 3.588, E: 4.478 },
  /** Mesuré par le client : axe de la tige au plus bas, glissière à plat. */
  axeBas: 56 * IN,
  patin: { long: 2.7, large: 0.9, haut: 0.13, lisse: 0.1 },
  /** Relevé sur la vue de côté 9.1 (échelle : patin de 2 700 mm). */
  poutre: { long: 2.92, haut: 0.12, large: 0.24, arriere: -1.94, avant: 0.98 },
  /** Axe du forage au-dessus de l'axe de bascule, et axe de la poutre (relevés). */
  axe: 0.51, poutreY: 0.21,
  bras: { long: 1.31, base: [-0.3, 0.3] },
  capot: { long: 0.9, haut: 0.62, large: 0.39, x0: 0.15, y0: 0.16, z0: 0.26 },
  /** Publié (9.14) : groupe PU6E. */
  pu6e: { A: 1.845, B: 1.25, C: 0.79 },
  /** Publié : diamètres (m). */
  broche: 0.078, porteTige: 0.102, tubeEtai: 0.05,
  /** Tige de calibre N de 3 m (le manuel RHS : tiges A, B, N et H de 1,5 et 3 m ; 100 kg au plus). */
  tige: { d: 0.07, long: 3 },
  /** Guidage du manipulateur (relevé). */
  rhs: { poutre: 2.9, z: -0.36, y: 0.16, pivot: [0.36, -0.52], course: 0.84, support: 1.3 },
};

// ------------------------------------------------------------------ matières

const M = {};
function matiere(nom) {
  if (M[nom]) return M[nom];
  const peinture = { metalness: 0, roughness: 0.42, specularIntensity: 1, clearcoat: 0.75, clearcoatRoughness: 0.14 };
  const defs = {
    // Jaune Epiroc, relevé sur les photos de la machine : teinte et lustre un peu inégaux (peinture au pistolet).
    jaune: [{ ...peinture, color: 0xf6c60c, roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.26 }, 'paint', { tint: 0.14, rough: 0.3, wave: 0.008 }],
    // Patin et capot : gris anthracite (photos).
    anthracite: [{ ...peinture, color: 0x565a61, roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paintSatin', { tint: 0.16, rough: 0.3 }],
    capot: [{ ...peinture, color: 0x4b4e55, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.35 }, 'paintSatin', { tint: 0.16, rough: 0.3 }],
    // Coffrets et couvercles du manipulateur : acier inoxydable brossé (photos).
    inox: [{ color: 0xb4b8bb, metalness: 0.9, roughness: 0.42 }, 'machined'],
    // Tubes galvanisés (rallonges, pied du tableau de bord).
    galva: [{ color: 0xaeb4b8, metalness: 0.85, roughness: 0.5 }, 'cast'],
    // Tige de forage : acier brun-gris.
    tige: [{ color: 0x4c4741, metalness: 0.85, roughness: 0.45 }, 'machined', { stretch: 10 }],
    ecran: [{ color: 0x2a7fc0, emissive: 0x1a5f9a, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0 }, null],
    bande: [{ ...peinture, color: 0xeeeeea, roughness: 0.38 }, 'paint'],
    sarcelle: [{ ...peinture, color: 0x1a9bb0 }, 'paint'],
    rouge: [{ ...peinture, color: 0xc8141c }, 'paint'],
    noirMat: [{ color: 0x202226, metalness: 0.1, roughness: 0.6 }, 'plastic'],
    // Gaine spiralée jaune du faisceau vers le groupe de puissance (photos), gaine spiralée noire des faisceaux.
    gaineJaune: [{ color: 0xf0c81e, metalness: 0, roughness: 0.55 }, 'plastic', { tint: 0.18, rough: 0.2 }],
    gaineNoire: [{ color: 0x17181a, metalness: 0, roughness: 0.72 }, 'plastic'],
    // Fond clair et tuiles de l'écran du tableau de bord (photo de l'écran allumé).
    ecranFond: [{ color: 0xaab6bd, emissive: 0x9fb0ba, emissiveIntensity: 0.22, roughness: 0.3, metalness: 0 }, null],
    tuile: [{ color: 0x6f9fc9, emissive: 0x4f86b8, emissiveIntensity: 0.3, roughness: 0.3, metalness: 0 }, null],
    laiton: [{ color: 0xb08d3a, metalness: 0.9, roughness: 0.35 }, 'machined'],
    zingue: [{ color: 0xc9c4a4, metalness: 0.85, roughness: 0.38 }, 'machined'],
  };
  const [p, fini, reglages] = defs[nom];
  let m = 'clearcoat' in p ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
  if (fini) m = withFinish(m, fini, reglages || null);
  m.name = `diamec-${nom}`;
  m.polygonOffset = true;
  m.polygonOffsetFactor = 1;
  m.polygonOffsetUnits = 1;
  return (M[nom] = m);
}

// ------------------------------------------------------------------ pose

/**
 * Pose de la glissière : axe de bascule (monde) au bout du bras du positionneur, et angle de la glissière.
 * incl : inclinaison vers le bas de l'avant (rad) ; hauteur : hauteur de l'axe de bascule.
 */
export function pose({ incl = 0, hauteur = COTE.axeBas - COTE.axe } = {}) {
  const [bx, by] = COTE.bras.base;
  const phi = Math.asin((hauteur - by) / COTE.bras.long);
  const pivot = [bx + COTE.bras.long * Math.cos(phi), hauteur];
  /** Point du repère de la glissière → monde. */
  const monde = (x, y, z = 0) => [pivot[0] + x * Math.cos(incl) + y * Math.sin(incl), pivot[1] - x * Math.sin(incl) + y * Math.cos(incl), z];
  return { incl, phi, pivot, monde };
}
/** À plat, au plus bas (photos du client, vue d'ensemble). */
export const POSE_PLAT = {};
/** Inclinée de 55° vers le bas, console murale au sol, jambes arrière posées (figures 2.4 et 4.2.1). */
export const POSE_INCLINEE = { incl: 55 * DEG, hauteur: 1.02 };

// ------------------------------------------------------------------ flexibles, gaines, câbles

const V3 = (p) => (p.isVector3 ? p : new THREE.Vector3(...p));
/** Points régulièrement espacés d'une courbe lisse passant par pts, avec un repère transporté (normale, binormale). */
function suivre(pts, pas) {
  const c = new THREE.CatmullRomCurve3(pts.map(V3), false, 'centripetal');
  const n = Math.max(8, Math.round(c.getLength() / pas));
  const out = [];
  let N = null;
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), t = c.getTangentAt(i / n);
    if (!N) { N = new THREE.Vector3(0, 1, 0); if (Math.abs(t.y) > 0.9) N.set(1, 0, 0); }
    N = N.clone().sub(t.clone().multiplyScalar(N.dot(t))).normalize();
    out.push({ p, t, N, B: t.clone().cross(N) });
  }
  return out;
}
/**
 * Faisceau sous gaine spiralée : âme lisse et spire en relief. serree : bande plate à spires jointives (gaine jaune des
 * photos) ; la spire suit alors un pas un peu irrégulier, comme une gaine enfilée à la main.
 */
function gaine(S, pts, r, mat, { serree = false } = {}) {
  if (serree) {
    const tour = 8, ligne = suivre(pts, (r * 0.62) / tour);
    let a = 0;
    const spire = ligne.map((q, i) => {
      a += ((2 * Math.PI) / tour) * (1 + 0.14 * Math.sin(i * 0.021) + 0.1 * Math.sin(i * 0.0077 + 1));
      return q.p.clone().addScaledVector(q.N, Math.cos(a) * r * 0.86).addScaledVector(q.B, Math.sin(a) * r * 0.86);
    });
    const g = S.group(
      S.tube(suivre(pts, r).map((q) => q.p), r * 0.9, mat, { seg: Math.round(ligne.length / 5), radial: 14, ends: 'none' }),
      S.tube(spire, r * 0.13, mat, { seg: spire.length, radial: 5, ends: 'none' }),
    );
    // Poussière légère seulement : posée au sol, elle disparaissait sous la boue du bas de machine.
    g.traverse((o) => { if (o.isMesh) o.userData.hautUsure = 0.45; });
    return g;
  }
  const pas = r * 1.15, parTour = 10;
  const ligne = suivre(pts, pas / parTour);
  const ame = S.tube(suivre(pts, r).map((q) => q.p), r * 0.9, mat, { seg: Math.round(ligne.length / 3), radial: 12, ends: 'none' });
  const spire = ligne.map((q, i) => { const a = (i / parTour) * 2 * Math.PI; return q.p.clone().addScaledVector(q.N, Math.cos(a) * r * 0.9).addScaledVector(q.B, Math.sin(a) * r * 0.9); });
  return S.group(ame, S.tube(spire, r * 0.2, mat, { seg: spire.length, radial: 5, ends: 'none' }));
}
/** Flexible hydraulique à embouts sertis. */
const flex = (S, pts, r = 0.0095) => S.hose(pts.map((p) => (p.isVector3 ? p.toArray() : p)), r);
/** Câble électrique à presse-étoupes. */
const cab = (S, pts, r = 0.006) => { const l = suivre(pts, 0.03).map((q) => q.p.toArray()); return S.cable(l, r, { seg: l.length }); };
/** Spires d'un câble lové à plat au sol, autour de (x, z) : points à insérer dans le tracé d'un câble. */
function love(x, z, r, tours, y = 0.012) {
  const out = [];
  for (let i = 0; i <= tours * 10; i++) { const a = (i / 10) * 2 * Math.PI; out.push([x + Math.cos(a) * r * (1 - i * 0.004), y + i * 0.0012, z + Math.sin(a) * r * (1 - i * 0.004)]); }
  return out;
}
/** Chaîne porte-câbles : maillons le long d'un tracé (plan xy), large de `large`. */
function chaine(S, pts, large, haut = 0.05) {
  const pas = 0.046, maillons = [];
  const ligne = [];
  // Tracé à pas constant le long de la ligne brisée/arc fournie.
  let reste = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), l = a.distanceTo(b);
    for (let d = reste; d < l; d += pas) ligne.push([a.clone().lerp(b, d / l), Math.atan2(b.y - a.y, b.x - a.x)]);
    reste = (reste + Math.ceil((l - reste) / pas) * pas) - l;
  }
  for (const [p, ang] of ligne) {
    const m = S.group(
      S.box(pas * 0.94, haut, 0.008, 'black', { pos: [0, 0, large / 2 - 0.004] }), S.box(pas * 0.94, haut, 0.008, 'black', { pos: [0, 0, -large / 2 + 0.004] }),
      S.box(pas * 0.5, 0.006, large, 'black', { pos: [0, haut / 2 - 0.003, 0] }), S.box(pas * 0.5, 0.006, large, 'black', { pos: [0, -haut / 2 + 0.003, 0] }),
    );
    m.position.copy(p);
    m.rotation.z = ang;
    maillons.push(m);
  }
  return S.group(...maillons);
}

/** Têtes de vis en un seul maillage (points [x, y, z], axe 'x', 'y' ou 'z'). */
const vis = (S, pts, axis, r = 0.009, h = 0.008, mat = 'steel') => S.merged(pts.map((p) => S.cyl(r, h, mat, { axis, seg: 6, pos: p })), mat);
/** Profil extrudé dans le plan (z, y), épaisseur e le long de x, centré en x. */
const profilX = (S, pts, e, x, mat, holes = []) => {
  const m = ([z, y]) => [-z, y];
  return S.at(S.extrude(pts.map(m), e, mat, { holes: holes.map((h) => (Array.isArray(h[0]) ? h.map(m) : [-h[0], h[1], h[2]])) }), [x, 0, 0], [0, Math.PI / 2, 0]);
};

// ------------------------------------------------------------------ unité de forage

/** Poulie à gorge, axe z. */
function poulie(S, r, e) {
  return S.group(
    S.lathe([[r * 0.25, -e / 2], [r, -e / 2], [r, -e * 0.3], [r * 0.82, 0], [r, e * 0.3], [r, e / 2], [r * 0.25, e / 2]], 'darkSteel', { axis: 'z', seg: 36 }),
    S.cyl(r * 0.25, e * 1.5, 'steel', { axis: 'z', seg: 16 }),
  );
}

/**
 * Pièces de l'unité de forage : [[repère, objet, éclaté], …], dans le repère du monde.
 * opts : pose ; tete : place du dispositif de rotation le long de la glissière ; jambes : jambes arrière posées ;
 * poulieRepliee : support des poulies rabattu sous l'axe (tige manipulée à l'arrière).
 */
export function uniteForage(S, { incl, hauteur, tete = -0.45, jambes = false, poulieRepliee = false } = {}) {
  const P = pose({ incl, hauteur });
  const C = COTE, J = matiere('jaune');
  const pieces = [];
  /** Groupe dans le repère de la glissière (origine à l'axe de bascule). */
  const glissiere = (...objets) => {
    const g = S.group(...objets);
    g.position.set(P.pivot[0], P.pivot[1], 0);
    g.rotation.z = -P.incl;
    return g;
  };
  const yp = C.poutreY, ya = C.axe;

  // ---- 6 : patin (traîneau), lisses percées, traverses en tube carré, tôle du pont tournant.
  {
    const { long, large, haut, lisse } = C.patin, h = long / 2, b = 0.07;
    const profil = [[-h + b, 0], [h - b, 0], [h, b], [h, haut], [-h, haut], [-h, b]];
    const trous = [];
    for (let x = -1.05; x <= 1.06; x += 0.14) if (Math.abs(x + 0.7) > 0.17 && Math.abs(x - 0.1) > 0.17) trous.push([x, haut * 0.5, 0.017]);
    const lisses = [-1, 1].map((s) => S.at(S.extrude(profil, lisse, matiere('anthracite'), { holes: trous }), [0, 0, s * (large / 2 - lisse / 2)]));
    const traverses = [-0.7, 0.1].map((x) => S.box(0.22, haut, large - 2 * lisse, matiere('anthracite'), { pos: [x, haut / 2, 0] }));
    // Bouts ouverts des traverses dans les flancs (photos).
    const bouts = [-0.7, 0.1].flatMap((x) => [-1, 1].map((s) => S.box(0.17, haut * 0.62, 0.004, matiere('noirMat'), { pos: [x, haut / 2, s * (large / 2 + 0.001)] })));
    const tole = S.box(1.02, 0.012, large - 2 * lisse, matiere('anthracite'), { pos: [-0.3, haut + 0.006, 0] });
    const barres = [-1.24, 1.24].map((x) => S.cyl(0.03, large - 2 * lisse, matiere('anthracite'), { axis: 'z', pos: [x, haut * 0.55, 0] }));
    // Platines d'ancrage aux quatre coins (boulons d'ancrage, 4.2.1).
    const platines = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => S.at(S.plate(0.2, 0.16, 0.012, matiere('anthracite'), { holes: [[-0.06, -0.045, 0.011], [0.06, -0.045, 0.011], [-0.06, 0.045, 0.011], [0.06, 0.045, 0.011]] }), [sx * 1.1, haut + 0.006, sz * (large / 2 - 0.08)])));
    pieces.push(['6', S.group(...lisses, ...traverses, ...bouts, tole, ...barres, ...platines), [0, -0.5, 0]]);
  }

  // ---- 13 : pont tournant (4.2.7), sur la tôle du patin.
  const [bx, by] = C.bras.base, y0 = C.patin.haut + 0.012;
  {
    const couronne = S.lathe([[0.1, 0], [0.31, 0], [0.31, 0.025], [0.24, 0.045], [0.1, 0.045]], J, { seg: 48, pos: [bx, y0, 0] });
    const boulons = S.boltCircle(12, 0.275, 0.014, 0.03, 'steel', { pos: [bx, y0 + 0.03, 0] });
    // Brides de blocage (blocs sombres autour de la couronne).
    const brides = [45, 135, 225, 315].map((a) => S.at(S.box(0.11, 0.05, 0.07, 'darkSteel', { r: 0.004 }), [bx + 0.345 * Math.cos(a * DEG), y0 + 0.025, 0.345 * Math.sin(a * DEG)], [0, -a * DEG, 0]));
    pieces.push(['13', S.group(couronne, boulons, ...brides), [0, -0.25, 0]]);
  }

  // ---- 12 : positionneur — socle, bras, deux vérins de relevage, vérin de bascule.
  {
    const L = C.bras.long, c = Math.cos(P.phi), s = Math.sin(P.phi);
    const sur = (t, d = 0) => [bx + t * L * c - d * s, by + t * L * s + d * c];
    const hj = by - y0 - 0.045; // hauteur de l'axe du bras au-dessus de la couronne
    const joue = [[-0.2, 0], [0.48, 0], [0.5, 0.02], [0.5, 0.05], [0.46, 0.085], [0.3, 0.1], ...Array.from({ length: 9 }, (_, i) => { const a = (25 + i * 17) * DEG; return [0.09 * Math.cos(a), hj + 0.09 * Math.sin(a)]; }), [-0.2, 0.07]];
    const socle = [-1, 1].map((k) => S.at(S.extrude(joue, 0.02, J, { holes: [[0, by - y0 - 0.045, 0.028], [-0.1, 0.045, 0.026], [0.13, 0.045, 0.026]] }), [bx, y0 + 0.045, k * 0.1]));
    const axeBase = S.cyl(0.027, 0.26, 'steel', { axis: 'z', pos: [bx, by, 0] });
    const bras = S.group(S.box(L, 0.17, 0.15, J, { r: 0.012 }), S.box(0.52, 0.045, 0.004, matiere('bande'), { pos: [0.05, 0, 0.077] }), S.box(0.52, 0.045, 0.004, matiere('bande'), { pos: [0.05, 0, -0.077] }));
    bras.position.set(...sur(0.5), 0);
    bras.rotation.z = P.phi;
    const tete = S.cyl(0.085, 0.16, J, { axis: 'z', pos: [...sur(1), 0] });
    const axeTete = S.cyl(0.03, 0.34, 'steel', { axis: 'z', pos: [...sur(1), 0] });
    const verin = (a, b, z, alesage) => {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const v = S.hydCylinder(Math.hypot(dx, dy), alesage, { material: 'black', ext: 0.4 });
      v.position.set(a[0], a[1], z);
      v.rotation.z = Math.atan2(dy, dx);
      return v;
    };
    const pied = [bx + 0.4, y0 + 0.11], attache = sur(0.66, -0.13);
    const relevage = [-1, 1].map((k) => verin(pied, attache, k * 0.115, 0.09));
    // Chapes ouvertes : deux plats de part et d'autre de l'œil de la tige, et l'axe qui les traverse.
    const chapes = [-1, 1].flatMap((k) => [
      ...[-0.027, 0.027].map((dz) => S.at(S.extrude([[-0.075, 0.09], [0.075, 0.09], [0.045, -0.02], [0.025, -0.045], [-0.025, -0.045], [-0.045, -0.02]], 0.012, J, { holes: [[0, 0, 0.017]] }), [...attache, k * 0.115 + dz], [0, 0, P.phi])),
      S.at(S.box(0.12, 0.012, 0.066, J), [...sur(0.66, -0.055), k * 0.115], [0, 0, P.phi]),
      S.cyl(0.0165, 0.08, 'steel', { axis: 'z', seg: 18, pos: [...attache, k * 0.115] }),
    ]);
    // Vérin de bascule : du bras à la chape arrière du berceau de la glissière (photo « swing plate et pivot »).
    const haut = P.monde(-0.75, 0.03), bas = sur(0.25, 0.12);
    const bascule = verin(bas, haut, 0, 0.08);
    const chapeBas = S.box(0.1, 0.1, 0.07, J, { pos: [...sur(0.25, 0.09), 0] });
    pieces.push(['12', S.group(...socle, axeBase, bras, tete, axeTete, ...relevage, ...chapes, bascule, chapeBas), [0, -0.1, -0.45]]);
  }

  // ---- 1 : châssis de glissière — poutre, rails, vérin d'avance direct, berceau, flasques de bout.
  {
    const { long, haut, large, arriere, avant } = C.poutre, xm = (arriere + avant) / 2;
    const poutre = S.box(long, haut, large, J, { r: 0.008, pos: [xm, yp, 0] });
    const rails = [-1, 1].map((k) => S.box(long - 0.1, 0.014, 0.036, 'steel', { pos: [xm, yp + haut / 2 + 0.007, k * 0.092] }));
    const fut = S.cyl(0.042, 1.95, matiere('inox'), { axis: 'x', pos: [arriere + 0.1 + 0.975, yp + haut / 2 + 0.046, 0] });
    const tigeV = S.cyl(0.022, 0.72, 'chrome', { axis: 'x', pos: [arriere + 2.05 + 0.36, yp + haut / 2 + 0.046, 0] });
    const flasque = (x) => S.at(S.extrude([[-0.27, -0.13], [0.27, -0.13], [0.27, 0.08], [0.15, 0.15], [-0.15, 0.15], [-0.27, 0.08]], 0.03, J, { holes: [[-0.19, 0, 0.027], [0.19, 0, 0.027]] }), [x, yp, 0], [0, Math.PI / 2, 0]);
    const visF = [avant - 0.034, arriere + 0.034].map((x) => vis(S, [-0.1, 0.1].flatMap((z) => [-0.08, 0.09].map((dy) => [x, yp + dy, z])), 'x', 0.012, 0.01));
    const berceau = S.box(1.0, 0.13, 0.3, J, { r: 0.01, pos: [-0.2, yp - haut / 2 - 0.065, 0] });
    const joues = [-1, 1].map((k) => S.at(S.extrude([[-0.2, 0.03], [0.2, 0.03], [0.07, -0.1], [-0.07, -0.1]], 0.02, J, { holes: [[0, -0.03, 0.03]] }), [0, 0.03, k * 0.105]));
    const chapeAr = S.box(0.12, 0.1, 0.08, J, { pos: [-0.75, 0.04, 0] });
    pieces.push(['1', glissiere(poutre, ...rails, fut, tigeV, flasque(avant - 0.015), flasque(arriere + 0.015), ...visF, berceau, ...joues, chapeAr), [0, 0.25, 0]]);
  }

  // ---- 14 : tubes de rallonge (mât télescopique), un de chaque côté de la poutre.
  const xAv = 1.33, xAr = -2.55, zt = 0.19;
  for (const k of [-1, 1]) pieces.push(['14', glissiere(S.cyl(C.tubeEtai / 2, xAv - xAr, matiere('galva'), { axis: 'x', seg: 24, pos: [(xAv + xAr) / 2, yp, k * zt] })), [0, 0, k * 0.35]]);

  // ---- 4 : console murale, au bout avant des tubes de rallonge.
  {
    const barre = S.box(0.03, 0.11, 0.66, J, { r: 0.004, pos: [xAv + 0.015, yp, 0] });
    const colliers = [-1, 1].map((k) => S.cyl(0.042, 0.07, J, { axis: 'x', pos: [xAv - 0.04, yp, k * zt] }));
    pieces.push(['4', glissiere(barre, ...colliers), [0.45, 0, 0]]);
  }

  // ---- 9 et 10 : poulie supérieure et poulie de tige, au bout arrière des tubes de rallonge.
  {
    const traverse = S.box(0.07, 0.08, 2 * zt + 0.1, J, { r: 0.006, pos: [xAr + 0.035, yp, 0] });
    const r = 0.12, a = poulieRepliee ? 12 * DEG : 62 * DEG, l = poulieRepliee ? 0.24 : 0.25;
    const cx = xAr - l * Math.cos(a), cy = yp + l * Math.sin(a);
    const flasques = [-1, 1].map((k) => S.at(S.extrude([[0.05, -0.05], [0.05, 0.05], [-l - 0.06, 0.05], [-l - 0.06, -0.05]], 0.012, J, { holes: [[-l, 0, 0.016]] }), [xAr, yp, k * 0.045], [0, 0, -a]));
    const sup = S.at(poulie(S, r, 0.05), [cx, cy, 0]);
    pieces.push(['9', glissiere(traverse, ...flasques, sup), [-0.4, 0.25, 0]]);
    const patte = S.box(0.14, 0.012, 0.09, J, { pos: [xAr + 0.14, yp + 0.05, 0.1] });
    const chape = [-1, 1].map((k) => S.box(0.012, 0.13, 0.09, J, { pos: [xAr + 0.14 + k * 0.03, yp + 0.11, 0.1] }));
    const tig = S.at(poulie(S, 0.065, 0.036), [xAr + 0.14, yp + 0.13, 0.1], [0, Math.PI / 2, 0]);
    pieces.push(['10', glissiere(patte, ...chape, tig), [-0.2, 0.4, 0.2]]);
  }

  // ---- 2 : dispositif de rotation (unité de rotation à broche creuse et mandrin).
  {
    const x = tete;
    const chariot = S.box(0.56, 0.03, 0.3, J, { r: 0.004, pos: [x, yp + 0.089, 0] });
    const patins = [-1, 1].flatMap((kx) => [-1, 1].map((kz) => S.box(0.12, 0.04, 0.06, 'darkSteel', { pos: [x + kx * 0.2, yp + 0.082, kz * 0.092] })));
    const socle = S.box(0.3, 0.1, 0.22, J, { pos: [x, ya - 0.16, 0] });
    // Carter à pans coupés (figure 4.1) et plaque arrière grise boulonnée.
    const pans = (h, w, c) => [[-w, -h], [w, -h], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c]];
    const carter = S.at(S.extrude(pans(0.165, 0.19, 0.045), 0.3, J, { bevel: 0.006 }), [x, ya, 0], [0, Math.PI / 2, 0]);
    const plaqueAr = S.group(profilX(S, pans(0.15, 0.17, 0.04).map(([z, y]) => [z, y + ya]), 0.022, x - 0.166, 'castIron', [[0, ya, 0.066]]),
      vis(S, [-0.14, 0.14].flatMap((z) => [-0.12, 0, 0.09].map((dy) => [x - 0.181, ya + dy, z])), 'x', 0.011, 0.01));
    const mandrin = S.lathe([[0.05, 0], [0.15, 0], [0.15, 0.062], [0.146, 0.064], [0.146, 0.07], [0.15, 0.072], [0.15, 0.19], [0.142, 0.2], [0.115, 0.21], [0.05, 0.21]], J, { axis: 'x', seg: 56, pos: [x + 0.15, 0, 0] });
    mandrin.position.y += ya;
    const nez = S.shell(0.095, C.broche / 2, 0.07, 'darkSteel', { axis: 'x', seg: 36, pos: [x + 0.395, ya, 0] });
    const broche = S.shell(0.062, C.broche / 2, 0.16, 'steel', { axis: 'x', seg: 36, pos: [x - 0.23, ya, 0] });
    // Moteur hydraulique, au-dessus à l'arrière, et son renvoi.
    const renvoi = S.group(S.at(S.extrude([[-0.17, 0.12], [-0.17, 0.33], [-0.1, 0.33], [0.05, 0.235], [0.08, 0.16], [0.08, 0.12]], 0.24, J, { bevel: 0.004 }), [x, ya, 0]), vis(S, [-0.1, 0.1].flatMap((z) => [0.2, 0.3].map((dy) => [x - 0.176, ya + dy, z])), 'x', 0.01, 0.01), vis(S, [[x - 0.13, ya + 0.29, 0.126], [x - 0.13, ya + 0.2, 0.126], [x + 0.03, ya + 0.2, 0.126], [x - 0.13, ya + 0.29, -0.126], [x - 0.13, ya + 0.2, -0.126], [x + 0.03, ya + 0.2, -0.126]], 'z', 0.008, 0.008));
    const moteur = S.group(S.box(0.022, 0.19, 0.19, 'castIron', { r: 0.02, pos: [x - 0.188, ya + 0.22, 0] }), S.lathe([[0, 0], [0.075, 0], [0.085, 0.025], [0.085, 0.13], [0.078, 0.135], [0.078, 0.145], [0.085, 0.15], [0.085, 0.24], [0, 0.24]], 'black', { axis: 'x', seg: 40, pos: [x - 0.435, ya + 0.22, 0] }));
    const culasse = S.box(0.07, 0.15, 0.15, 'darkSteel', { r: 0.01, pos: [x - 0.455, ya + 0.22, 0] });
    const brideAv = S.cyl(0.175, 0.024, J, { axis: 'x', seg: 40, pos: [x + 0.16, ya, 0] });
    const visAv = S.boltCircle(8, 0.16, 0.012, 0.016, 'steel', { axis: 'x', pos: [x + 0.172, ya, 0], washer: false });
    const nervures = [-1, 1].map((k) => S.box(0.26, 0.012, 0.02, J, { pos: [x, ya + k * 0.1, 0.195] }));
    const anneau = S.at(S.torus(0.028, 0.007, 'steel', { axis: 'z' }), [x + 0.115, ya + 0.19, 0]);
    const plaque = S.at(S.nameplate(0.09, 0.055), [x + 0.02, ya, 0.1915]);
    const orifices = S.box(0.09, 0.06, 0.11, 'darkSteel', { r: 0.004, pos: [x - 0.3, ya + 0.315, 0] });
    const bouchons = [-1, 1].map((k) => S.cyl(0.012, 0.014, 'steel', { seg: 6, pos: [x - 0.3 + k * 0.022, ya + 0.35, 0] }));
    const vidange = S.cyl(0.014, 0.012, 'steel', { axis: 'z', seg: 6, pos: [x - 0.08, ya - 0.13, 0.195] });
    pieces.push(['2', glissiere(chariot, ...patins, socle, carter, plaqueAr, mandrin, nez, broche, renvoi, moteur, culasse, brideAv, visAv, ...nervures, anneau, plaque, orifices, ...bouchons, vidange), [0, 0.6, 0]]);
  }

  // ---- 3 : porte-tige, à l'avant de la glissière (ouverture hydraulique, fermeture au gaz).
  {
    const x = C.poutre.avant - 0.17;
    const pied = S.box(0.18, ya - 0.13 - yp - 0.06, 0.24, J, { pos: [x, (ya - 0.13 + yp + 0.06) / 2, 0] });
    // Corps à pans coupés entre deux flasques, chapeau à deux bouchons (figure 4.1).
    const pan = (h, w, c) => [[-w + c, ya - h], [w - c, ya - h], [w, ya - h + c], [w, ya + h - c], [w - c, ya + h], [-w + c, ya + h], [-w, ya + h - c], [-w, ya - h + c]];
    const corps = S.group(
      profilX(S, pan(0.13, 0.14, 0.05), 0.15, x, J, [[0, ya, C.porteTige / 2 + 0.004]]),
      ...[-1, 1].map((k) => profilX(S, pan(0.15, 0.165, 0.06), 0.018, x + k * 0.084, J, [[0, ya, C.porteTige / 2 + 0.004]])),
      ...[-1, 1].map((k) => vis(S, [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [[x + k * 0.097, ya + a * 0.055, b * 0.145], [x + k * 0.097, ya + a * 0.125, b * 0.075]])), 'x', 0.01, 0.009)),
      ...[-1, 1].map((k) => S.cyl(0.022, 0.012, 'darkSteel', { seg: 20, pos: [x, ya + 0.134, k * 0.045] })),
    );
    const bride = S.shell(0.135, C.porteTige / 2, 0.025, 'zinc', { axis: 'x', seg: 48, pos: [x + 0.107, ya, 0] });
    const visBr = S.boltCircle(8, 0.112, 0.012, 0.02, 'steel', { axis: 'x', pos: [x + 0.12, ya, 0] });
    const arriere = S.shell(0.1, C.porteTige / 2, 0.02, 'darkSteel', { axis: 'x', seg: 36, pos: [x - 0.103, ya, 0] });
    const gaz = [-1, 1].map((k) => S.cyl(0.058, 0.16, J, { axis: 'z', pos: [x, ya, k * 0.23] }));
    const fonds = [-1, 1].map((k) => S.cyl(0.05, 0.02, 'steel', { axis: 'z', pos: [x, ya, k * 0.32] }));
    pieces.push(['3', glissiere(pied, corps, bride, visBr, arriere, ...gaz, ...fonds), [0.25, 0.5, 0]]);
  }

  // ---- 8 : palan de travail au câble (treuil), suspendu sous l'arrière de la glissière.
  {
    const x = -1.35, y = -0.36;
    const pendards = [-1, 1].map((k) => S.at(S.extrude([[-0.09, 0], [0.09, 0], [0.09, yp - 0.06 - y], [-0.09, yp - 0.06 - y]], 0.014, J), [x, y, k * 0.165]));
    const flasques = [-1, 1].map((k) => S.cyl(0.22, 0.012, J, { axis: 'z', seg: 40, pos: [x, y, k * 0.14] }));
    const fut = S.cyl(0.1, 0.28, J, { axis: 'z', pos: [x, y, 0] });
    const cable = S.cyl(0.165, 0.262, 'darkSteel', { axis: 'z', seg: 40, pos: [x, y, 0] });
    const carterT = S.cyl(0.2, 0.06, matiere('anthracite'), { axis: 'z', seg: 40, pos: [x, y, 0.205] });
    const moteur = S.cyl(0.07, 0.15, 'black', { axis: 'z', pos: [x, y, -0.25] });
    // Enroulement de niveau (entretien, section 12) : deux barres et un guide-câble devant le tambour.
    const niveau = S.group(
      ...[-1, 1].map((k) => S.cyl(0.011, 0.3, 'chrome', { axis: 'z', seg: 14, pos: [x - 0.255, y + 0.07 + k * 0.03, 0] })),
      S.box(0.05, 0.1, 0.04, 'darkSteel', { r: 0.004, pos: [x - 0.255, y + 0.07, 0.04] }),
      ...[-1, 1].map((k) => S.box(0.3, 0.05, 0.012, J, { pos: [x - 0.14, y + 0.07, k * 0.152] })),
    );
    // Spires du câble de 4,75 mm sur le tambour.
    const spires = Array.from({ length: 26 }, (_, i) => S.torus(0.165, 0.0045, 'steel', { axis: 'z', pos: [x, y, -0.125 + i * 0.01] }));
    const grille = S.group(S.box(0.22, 0.2, 0.012, J, { r: 0.004, pos: [x, y, -0.335] }), ...Array.from({ length: 6 }, (_, i) => S.box(0.16, 0.008, 0.004, matiere('noirMat'), { pos: [x, y - 0.06 + i * 0.024, -0.342] })), ...[-1, 1].flatMap((k) => [-1, 1].map((m) => S.rod([x + k * 0.1, y + m * 0.09, -0.335], [x + k * 0.1, y + m * 0.09, -0.15], 0.006, 'steel', 8))));
    const visT = S.boltCircle(8, 0.17, 0.008, 0.01, 'steel', { axis: 'z', pos: [x, y, 0.237], washer: false });
    pieces.push(['8', glissiere(...pendards, ...flasques, fut, cable, carterT, moteur, niveau, ...spires, grille, visT), [-0.3, -0.2, 0.5]]);
  }

  // ---- 5 : vannes de réglage sous leur capot, à droite du patin ; découpe d'accès aux vannes du positionneur.
  {
    const { long, haut, large, x0, y0: yc, z0 } = C.capot, ch = 0.07;
    const profil = [[0, 0], [large, 0], [large, haut - ch], [large - ch, haut], [ch, haut], [0, haut - ch]];
    const caisse = S.at(S.extrude(profil, long, matiere('capot')), [x0 + long / 2, yc, z0], [0, -Math.PI / 2, 0]);
    const decoupe = S.box(0.46, 0.26, 0.006, matiere('noirMat'), { pos: [x0 + long / 2, yc + haut * 0.5, z0 + large + 0.002] });
    const leviers = [-0.12, 0, 0.12].map((dx) => S.group(S.cyl(0.006, 0.09, 'steel', { pos: [x0 + long / 2 + dx, yc + haut * 0.5 + 0.03, z0 + large + 0.02] }), S.ball(0.014, 'black', { pos: [x0 + long / 2 + dx, yc + haut * 0.5 + 0.08, z0 + large + 0.02] })));
    const bandeau = S.box(0.006, haut - 0.2, 0.06, matiere('sarcelle'), { pos: [x0 - 0.002, yc + haut / 2 - 0.02, z0 + large - 0.06] });
    const supports = [0.2, 0.7].map((dx) => S.box(0.06, 0.05, large, matiere('anthracite'), { pos: [x0 + dx, yc - 0.02, z0 + large / 2] }));
    const visC = [0.04, long - 0.04].flatMap((dx) => [0.05, haut - 0.12].map((dy) => S.cyl(0.008, 0.006, 'steel', { axis: 'z', seg: 12, pos: [x0 + dx, yc + dy, z0 + large + 0.002] })));
    const cadre = S.group(S.box(0.5, 0.02, 0.008, matiere('capot'), { pos: [x0 + long / 2, yc + haut * 0.5 + 0.14, z0 + large + 0.003] }), S.box(0.5, 0.02, 0.008, matiere('capot'), { pos: [x0 + long / 2, yc + haut * 0.5 - 0.14, z0 + large + 0.003] }));
    // Prises des câbles sur le bout arrière du capot, repérées PU et RHS (photo).
    const prises = S.group(S.box(0.004, 0.16, 0.06, matiere('zingue'), { pos: [x0 - 0.003, yc + 0.3, z0 + 0.05] }), ...[0, 1, 2].map((i) => S.cyl(0.013, 0.02, 'steel', { axis: 'x', seg: 14, pos: [x0 - 0.012, yc + 0.26 + i * 0.045, z0 + 0.05] })));
    const traversees = S.group(S.box(0.006, 0.12, 0.3, 'darkSteel', { pos: [x0 - 0.004, yc + 0.13, z0 + 0.2] }), ...[0, 1, 2, 3, 4].map((i) => S.cyl(0.017, 0.03, 'steel', { axis: 'x', seg: 6, pos: [x0 - 0.018, yc + 0.12, z0 + 0.06 + i * 0.045] })));
    pieces.push(['5', S.group(caisse, decoupe, ...leviers, bandeau, ...supports, ...visC, cadre, prises, traversees), [0, 0, 0.6]]);
  }

  // ---- 7 : jambes arrière (tubes d'étai télescopiques), du patin au haut du mât.
  if (jambes) {
    for (const k of [-1, 1]) {
      const bas = new THREE.Vector3(-1.24, C.patin.haut * 0.55 + 0.05, k * 0.27), haut = new THREE.Vector3(...P.monde(xAr + 0.4, yp, k * (zt + 0.06)));
      const mi = bas.clone().lerp(haut, 0.52);
      const g = S.group(S.rod(bas, mi, 0.03, 'black', 20), S.rod(mi, haut, C.tubeEtai / 2, matiere('galva'), 20), S.cyl(0.04, 0.06, 'darkSteel', { axis: 'z', pos: bas.toArray() }), S.cyl(0.04, 0.06, 'darkSteel', { axis: 'z', pos: haut.toArray() }));
      pieces.push(['7', g, [-0.5, 0, k * 0.4]]);
    }
  }
  // ---- 15 : chaîne porte-câbles de la glissière (figure 2.4) et flexibles hydrauliques de l'unité de forage.
  {
    const G = (x, y, z) => new THREE.Vector3(...P.monde(x, y, z));
    const Lb = C.bras.long, cb = Math.cos(P.phi), sb = Math.sin(P.phi);
    const B = (t, d, z) => new THREE.Vector3(bx + t * Lb * cb - d * sb, by + t * Lb * sb + d * cb, z);
    const N = matiere('gaineNoire');
    // Chaîne : brin fixe sur une goulotte au flanc droit de la poutre, boucle vers l'avant, brin mobile lié au chariot.
    const zc = 0.275, R = 0.085, xf = -0.72, yb = yp - 0.035, long = 1.2;
    const xl = (long - Math.PI * R + xf + tete) / 2;
    const arc = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i / 8) * Math.PI; return [xl + R * Math.cos(a), yb + R + R * Math.sin(a), zc]; });
    const ch = chaine(S, [[xf, yb, zc], [xl, yb, zc], ...arc.slice(1), [tete - 0.02, yb + 2 * R, zc]], 0.085);
    const goulotte = S.group(
      S.box(xl + R - xf + 0.3, 0.004, 0.1, matiere('galva'), { pos: [(xl + R + xf + 0.3) / 2, yb - 0.028, zc] }),
      S.box(xl + R - xf + 0.3, 0.03, 0.003, matiere('galva'), { pos: [(xl + R + xf + 0.3) / 2, yb - 0.014, zc + 0.05] }),
      ...[xf + 0.05, (xf + xl) / 2 + 0.2, xl + R + 0.2].map((x) => S.box(0.04, 0.008, zc - 0.07, J, { pos: [x, yb - 0.034, (zc + 0.17) / 2] })),
    );
    // Potence du chariot qui entraîne le brin mobile.
    const potence = S.group(S.box(0.06, 0.012, zc - 0.1, J, { pos: [tete - 0.05, yb + 2 * R + 0.034, (zc + 0.14) / 2 + 0.02] }), S.box(0.06, 0.07, 0.012, J, { pos: [tete - 0.05, yb + 2 * R + 0.005, zc + 0.05] }));
    const local = glissiere(ch, goulotte, potence);
    // Flexibles du brin mobile vers le moteur de rotation, le carter (graissage) et le mandrin.
    const dep = (dz) => G(tete - 0.06, yb + 2 * R, zc + dz);
    const rot = [
      flex(S, [dep(-0.02), G(tete - 0.22, ya - 0.02, 0.27), G(tete - 0.46, ya + 0.1, 0.2), G(tete - 0.5, ya + 0.24, 0.1), G(tete - 0.49, ya + 0.25, 0.05)], 0.0125),
      flex(S, [dep(0.02), G(tete - 0.25, ya - 0.06, 0.3), G(tete - 0.52, ya + 0.06, 0.2), G(tete - 0.55, ya + 0.19, 0.06), G(tete - 0.49, ya + 0.19, -0.02)], 0.0125),
      flex(S, [dep(0), G(tete - 0.2, ya - 0.1, 0.27), G(tete - 0.34, ya + 0.02, 0.22), G(tete - 0.3, ya + 0.14, 0.12), G(tete - 0.3, ya + 0.22, 0.085)], 0.008),
      flex(S, [dep(-0.03), G(tete - 0.02, ya - 0.14, 0.25), G(tete + 0.1, ya - 0.1, 0.23), G(tete + 0.12, ya - 0.05, 0.195)], 0.008),
    ];
    // Faisceau principal : du capot des vannes, le long du bras du positionneur, jusqu'à la bride sous le berceau.
    const A = G(-0.42, 0.05, 0.205);
    const tronc = gaine(S, [[C.capot.x0 + 0.2, C.capot.y0 + 0.3, C.capot.z0 + 0.01], [C.capot.x0 + 0.17, C.capot.y0 + 0.34, 0.2], B(0.52, 0.03, 0.15), B(0.7, 0.1, 0.175), A], 0.036, N);
    const bride = glissiere(S.box(0.07, 0.11, 0.05, 'darkSteel', { r: 0.006, pos: [-0.42, 0.05, 0.175] }));
    // De la bride au brin fixe de la chaîne.
    const versChaine = gaine(S, [A, G(-0.5, 0.105, 0.235), G(-0.61, yb - 0.022, 0.265), G(xf + 0.02, yb, zc)], 0.03, N);
    // Vérin d'avance : deux flexibles sous la poutre jusqu'aux traversées de l'arrière.
    const avance = [-1, 1].map((k) => flex(S, [A.clone().add(new THREE.Vector3(0, 0, 0)), G(-0.62, 0.08 + k * 0.012, 0.18), G(-0.95, 0.12, 0.1 + k * 0.02), G(-1.5, 0.135, 0.05 + k * 0.03), G(-1.62, 0.148, 0.05 + k * 0.03)], 0.011));
    const traversees = glissiere(...[-1, 1].map((k) => S.cyl(0.016, 0.02, 'steel', { seg: 6, pos: [-1.62, 0.142, 0.05 + k * 0.03] })));
    // Porte-tige : ouverture hydraulique (deux flexibles vers l'avant).
    const xpt = C.poutre.avant - 0.17;
    const porteTige = [-1, 1].map((k) => flex(S, [A, G(-0.2, 0.09 + k * 0.01, 0.23), G(0.2, 0.1 + k * 0.01, 0.225), G(0.5, 0.16 + k * 0.01, 0.21), G(xpt - 0.16, ya - 0.2, 0.13 + k * 0.03), G(xpt - 0.105, ya - 0.08, 0.1 + k * 0.04)], 0.008));
    // Palan : deux flexibles du moteur, qui passent sous la poutre vers la gauche.
    const palan = [-1, 1].map((k) => flex(S, [A, G(-0.62, 0.0, 0.14), G(-0.98, -0.08 + k * 0.012, -0.05), G(-1.2, -0.2, -0.24), G(-1.33 + k * 0.025, -0.3, -0.27)], 0.011));
    // Vérins du positionneur : du capot aux pieds des vérins de relevage et au vérin de bascule.
    const pied = [bx + 0.4, y0 + 0.11];
    const verins = [
      ...[-1, 1].map((k) => flex(S, [[C.capot.x0 + 0.1, C.capot.y0 + 0.2, C.capot.z0 + 0.005], [C.capot.x0 + 0.02, C.capot.y0 + 0.12, 0.2], [pied[0] + 0.06, pied[1] + 0.03, 0.16], [pied[0] + 0.08, pied[1] + 0.045, 0.115 + k * 0.012]], 0.008)),
      ...[-1, 1].map((k) => flex(S, [[C.capot.x0 + 0.16, C.capot.y0 + 0.26, C.capot.z0 + 0.005], [C.capot.x0 + 0.02, C.capot.y0 + 0.22, 0.15], B(0.2, 0.2, 0.09), B(0.3 + k * 0.02, 0.17, 0.045)], 0.008)),
    ];
    pieces.push(['15', S.group(local, ...rot, tronc, bride, versChaine, ...avance, traversees, ...porteTige, ...palan, ...verins), [0, 0.15, 0.75]]);
  }
  return { pieces, P };
}

/**
 * Liaisons du manipulateur de tiges avec la foreuse, dans le repère du monde : flexibles RHP1 et RHT1 (pression et
 * retour, section 9 du manuel RHS) du capot des vannes au bloc de valves, câble du coffret de raccordement.
 */
export function liaisonsRHS(S, P, chariot = -1.35) {
  const C = COTE, R = C.rhs;
  const G = (x, y, z) => new THREE.Vector3(...P.monde(x, y, z));
  const pont = C.patin.haut + 0.022, x0 = C.capot.x0, y0 = C.capot.y0, z0 = C.capot.z0;
  const bloc = (dx) => G(chariot + 0.06 + dx, R.y - 0.115, R.z - 0.19);
  const sol = (dz) => [[x0 - 0.06, pont + 0.03, z0 + 0.06 + dz], [-0.55, pont, 0.37 + dz], [-0.78 - dz, pont, 0.2], [-0.8 - dz, pont, -0.25], [-0.72, pont + 0.03, -0.42 + dz]];
  // Du pont au manipulateur : le flexible retombe au sol à gauche du patin, puis remonte en boucle lâche.
  const montee = (fin, dz) => [[-0.78, 0.045, -0.6 + dz], [-0.8, 0.018, -0.82 + dz], [(fin.x - 0.8) / 2, 0.02, -1.08 + dz], [fin.x + 0.02, Math.max(0.24, fin.y * 0.3), Math.min(fin.z - 0.3, -1.05 + dz)], [fin.x, fin.y * 0.68, fin.z - 0.12], fin.clone().add(new THREE.Vector3(0, -0.1, -0.005)), fin];
  const tuyau = (dz, dx) => flex(S, [[x0 - 0.005, y0 + 0.12, z0 + 0.06 + dz], ...sol(dz), ...montee(bloc(dx), dz)], 0.0125);
  const coffret = G(chariot - 0.3, R.y - 0.115, R.z - 0.2);
  const cable = cab(S, [[x0 - 0.005, y0 + 0.26, z0 + 0.05], [x0 - 0.08, pont + 0.05, z0 + 0.0], ...sol(-0.07).slice(1), ...montee(coffret, -0.07)], 0.008);
  return S.group(tuyau(0, -0.03), tuyau(0.04, 0.03), cable);
}

// ------------------------------------------------------------------ manipulateur de tiges RHS

/**
 * Pièces du manipulateur de tiges, dans le repère de la glissière (origine à l'axe de bascule, x vers l'avant) :
 * [[repère, objet, éclaté], …]. chariot : place du bras le long de la poutrelle de guidage. La tige est tenue dans
 * l'axe du forage (position « centre du forage M1 »).
 */
export function manipulateur(S, { chariot = -1.35, tige = true } = {}) {
  const C = COTE, R = C.rhs, J = matiere('jaune'), I = matiere('inox');
  const pieces = [];
  const xc = chariot, [py, pz] = R.pivot;
  const portee = Math.hypot(C.axe - py, -pz), theta = Math.atan2(-pz, C.axe - py);
  /** Groupe dans le repère du bras : origine à l'axe de pivotement, y vers la tige, z en travers. */
  const bras = (...objets) => {
    const g = S.group(...objets);
    g.position.set(xc, py, pz);
    g.rotation.x = theta;
    return g;
  };
  const demi = R.course / 2, uc = portee - 0.14; // colonnes de la glissière de tige

  // ---- A : poutrelle de guidage, fixée aux deux flasques de bout de la glissière (10 vis M16).
  {
    const x0 = C.poutre.arriere - 0.05, x1 = x0 + R.poutre, xm = (x0 + x1) / 2;
    const caisson = S.box(R.poutre, 0.18, 0.14, J, { r: 0.008, pos: [xm, R.y, R.z] });
    const fente = S.box(1.9, 0.022, 0.004, matiere('noirMat'), { pos: [xm, R.y, R.z - 0.071] });
    const bouchon = S.cyl(0.06, 0.03, 'black', { axis: 'x', pos: [x1 + 0.015, R.y, R.z] });
    const visB = S.boltCircle(5, 0.035, 0.008, 0.012, 'steel', { axis: 'x', pos: [x1 + 0.032, R.y, R.z] });
    // Capots gris arrondis au-dessus et au-dessous du caisson, blocs d'extrémité boulonnés (figure 4.3).
    const demiRond = (s) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [R.z + 0.055 * Math.cos(a), R.y + s * (0.088 + 0.032 * Math.sin(a))]; });
    const capots = [-1, 1].map((k) => profilX(S, demiRond(k), R.poutre - 0.3, xm, I));
    const blocs = [x0 + 0.02, x1 - 0.02].map((x, i) => S.group(profilX(S, [[R.z - 0.09, R.y - 0.12], [R.z + 0.09, R.y - 0.12], [R.z + 0.09, R.y + 0.12], [R.z - 0.09, R.y + 0.12]], 0.016, x, J), vis(S, [-0.07, 0.07].flatMap((dz) => [-0.1, 0.1].map((dy) => [x + (i ? 0.012 : -0.012), R.y + dy, R.z + dz])), 'x', 0.009)));
    const pattes = [C.poutre.arriere + 0.045, C.poutre.avant - 0.045].map((x) => S.group(
      S.at(S.extrude([[R.z + 0.07, R.y - 0.09], [-0.12, R.y - 0.09], [-0.12, C.poutreY + 0.07], [R.z + 0.07, R.y + 0.09]], 0.02, J, { holes: [[-0.19, C.poutreY, 0.03]] }), [x, 0, 0], [0, -Math.PI / 2, 0]),
      // Anneau de levage (B, section 10.1).
      S.at(S.extrude([[-0.035, 0], [0.035, 0], [0.035, 0.05], [0, 0.08], [-0.035, 0.05]], 0.016, J, { holes: [[0, 0.04, 0.016]] }), [x, R.y + 0.09, R.z], [0, -Math.PI / 2, 0]),
    ));
    // Panneaux de sécurité (section 3.2) : levage près des deux anneaux, écrasement des mains de part et d'autre du chariot.
    const etiquettes = [['levage', x0 + 0.2], ['mains', x0 + 0.62], ['mains', xm + 0.75], ['levage', x1 - 0.2]].map(([n, x]) => picto(n, 0.062, 0.062, [x, R.y + 0.051, R.z - 0.0712], Math.PI));
    const visP = [C.poutre.arriere + 0.045, C.poutre.avant - 0.045].flatMap((x) => [0, 1, 2, 3, 4].map((i) => S.cyl(0.012, 0.012, 'steel', { axis: 'x', seg: 6, pos: [x + 0.012, R.y - 0.06 + (i % 3) * 0.06, i < 3 ? R.z + 0.1 : -0.14] })));
    pieces.push(['A', S.group(caisson, ...capots, ...blocs, fente, bouchon, visB, ...pattes, ...etiquettes, ...visP), [0, -0.3, -0.5]]);
  }

  // ---- B : bras principal — chariot sur la poutrelle, actionneur de pivotement, deux flasques, glissière de tige.
  {
    const selle = S.box(0.34, 0.06, 0.2, J, { r: 0.006, pos: [xc, R.y + 0.125, R.z] });
    const flancs = S.box(0.34, 0.24, 0.03, J, { pos: [xc, R.y + 0.03, R.z - 0.087] });
    const pivoteur = S.cyl(0.1, 0.4, J, { axis: 'x', seg: 36, pos: [xc, py, pz] });
    const fonds = [-1, 1].map((k) => S.cyl(0.075, 0.03, 'darkSteel', { axis: 'x', pos: [xc + k * 0.215, py, pz] }));
    const flasque = [...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 + i / 8); return [0.1 * Math.cos(a), 0.02 + 0.1 * Math.sin(a)]; }), [0.085, 0.16], [0.125, portee - 0.19], [0.125, portee - 0.07], [0.1, portee - 0.045], [-0.1, portee - 0.045], [-0.125, portee - 0.07], [-0.125, portee - 0.19], [-0.085, 0.16]];
    const flasques = [-1, 1].map((k) => S.at(S.extrude(flasque, 0.02, J, { holes: [[0, 0.125, 0.036], [0, 0.245, 0.036]] }), [k * demi, 0, 0], [0, -Math.PI / 2, 0]));
    const visB = [-1, 1].map((k) => vis(S, [[-0.055, 0.02], [0.055, 0.02], [-0.04, -0.045], [0.04, -0.045], [-0.105, uc], [0.105, uc], [-0.045, uc + 0.045], [0.045, uc + 0.045]].map(([z, u]) => [k * (demi + 0.014), u, z]), 'x', 0.009, 0.009));
    const entretoises = [S.cyl(0.03, R.course, J, { axis: 'x', pos: [0, 0.03, 0] }), S.box(R.course - 0.02, 0.05, 0.05, J, { r: 0.004, pos: [0, 0.185, 0] })];
    const colonnes = [-1, 1].map((k) => S.cyl(0.03, R.course + 0.06, 'chrome', { axis: 'x', seg: 28, pos: [0, uc, k * 0.075] }));
    // Câble d'arrêt d'urgence le long du bras (6.1.3).
    const cableAU = S.group(S.cyl(0.004, R.course, matiere('rouge'), { axis: 'x', seg: 8, pos: [0, 0.2, 0.082] }), ...[-1, 1].map((k) => S.cyl(0.009, 0.05, 'steel', { axis: 'x', seg: 10, pos: [k * (demi - 0.035), 0.2, 0.082] })));
    pieces.push(['B', S.group(selle, flancs, pivoteur, ...fonds, bras(...flasques, ...visB, ...entretoises, ...colonnes, cableAU)), [0, -0.1, -0.6]]);
  }

  // ---- D : revêtement extérieur (fourreau du vérin de la glissière de tige, entre les préhenseurs).
  pieces.push(['D', bras(S.cyl(0.05, 0.3, J, { axis: 'x', seg: 32, pos: [0, uc, 0] })), [0, 0.5, -0.3]]);

  // ---- E : préhenseurs de tige (deux), sur les colonnes ; mâchoires à galets autour de la tige.
  for (const k of [-1, 1]) {
    const x = k * 0.21;
    // Deux flasques découpés entretoisés autour des colonnes, moyeux sur celles-ci (figure 4.3).
    const plat = [[-0.12, uc - 0.04], [-0.1, uc - 0.06], [0.1, uc - 0.06], [0.12, uc - 0.04], [0.12, uc + 0.035], [0.055, uc + 0.075], [0.05, uc + 0.15], [-0.05, uc + 0.15], [-0.055, uc + 0.075], [-0.12, uc + 0.035]];
    const corps = S.group(
      ...[-1, 1].map((s) => profilX(S, plat, 0.014, x + s * 0.034, J, [[0, uc, 0.022]])),
      ...[-1, 1].map((s) => S.shell(0.045, 0.031, 0.11, J, { axis: 'x', seg: 28, pos: [x, uc, s * 0.075] })),
      ...[-1, 1].map((s) => vis(S, [[-0.03, uc + 0.05], [0.03, uc + 0.05], [-0.03, uc + 0.125], [0.03, uc + 0.125]].map(([z, u]) => [x + s * 0.045, u, z]), 'x', 0.008)),
    );
    const col = S.box(0.054, 0.1, 0.07, J, { pos: [x, uc + 0.095, 0] });
    const rg = C.tige.d / 2 + 0.005;
    const griffe = [[0.04, -0.16], [0.085, -0.16], [0.085, -0.02], ...Array.from({ length: 9 }, (_, i) => { const a = -0.15 + (i / 8) * 2.0; return [Math.cos(a) * (rg + 0.03), Math.sin(a) * (rg + 0.03)]; }), ...Array.from({ length: 9 }, (_, i) => { const a = 1.85 - (i / 8) * 2.3; return [Math.cos(a) * rg, Math.sin(a) * rg]; }), [0.04, -0.06]];
    const machoires = [-1, 1].map((s) => S.at(S.extrude(griffe, 0.022, J), [x, portee, 0], [0, s * Math.PI / 2, 0]));
    const galets = [-1, 1].flatMap((s) => [-1, 1].map((t) => S.cyl(0.016, 0.06, 'steel', { axis: 'x', seg: 16, pos: [x, portee + t * 0.03, s * (C.tige.d / 2 + 0.014)] })));
    const verinP = S.cyl(0.028, 0.16, 'black', { axis: 'z', pos: [x, uc + 0.02, -0.17] });
    pieces.push(['E', bras(corps, col, ...machoires, ...galets, verinP), [k * 0.25, 0.55, -0.15]]);
  }

  // ---- F : support de tige, au bout de deux tiges de guidage, avec le capteur d'extrémité de tige.
  {
    const x1 = -demi, x0 = x1 - R.support;
    const guides = [-1, 1].map((k) => S.cyl(0.0125, R.support, matiere('galva'), { axis: 'x', seg: 14, pos: [(x0 + x1) / 2, uc, k * 0.075] }));
    const ressort = S.spring(0.03, 0.006, 0.14, 7, 'darkSteel', { axis: 'x', pos: [x1 - 0.08, uc, 0.075] });
    const traverse = S.box(0.03, 0.06, 0.24, J, { r: 0.004, pos: [x0, uc, 0] });
    const potence = S.at(S.extrude([[-0.05, uc - 0.03], [0.05, uc - 0.03], [0.035, portee - 0.06], [-0.035, portee - 0.06]], 0.016, J), [x0, 0, 0], [0, -Math.PI / 2, 0]);
    // Berceau en demi-coquille sous la tige.
    const berceau = S.at(S.extrude(Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI; return [Math.cos(a) * 0.058, Math.sin(a) * 0.058]; }).concat(Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 - (i / 12) * Math.PI; return [Math.cos(a) * 0.042, Math.sin(a) * 0.042]; })), 0.1, I), [x0, portee, 0], [0, -Math.PI / 2, 0]);
    pieces.push(['F', bras(...guides, ressort, traverse, potence, berceau), [-0.5, 0.2, -0.3]]);
  }

  // ---- C : pince à cordon, à l'avant du bras (côté dispositif de rotation).
  {
    const x = demi + 0.13;
    const tole = S.at(S.extrude([[-0.1, 0.2], [0.1, 0.2], [0.07, portee - 0.09], [-0.07, portee - 0.09]], 0.012, I), [demi + 0.03, 0, 0], [0, -Math.PI / 2, 0]);
    const console = S.box(0.2, 0.05, 0.12, J, { pos: [x - 0.03, portee - 0.115, 0] });
    const mors = [-1, 1].map((s) => S.box(0.07, 0.11, 0.035, J, { r: 0.006, pos: [x, portee - 0.03, s * (C.tige.d / 2 + 0.02)] }));
    const garnitures = [-1, 1].map((s) => S.box(0.06, 0.05, 0.012, 'darkSteel', { pos: [x, portee, s * (C.tige.d / 2 + 0.004)] }));
    pieces.push(['C', bras(tole, console, ...mors, ...garnitures), [0.45, 0.3, -0.2]]);
  }

  // ---- G : bloc de valves, sur le flanc extérieur du chariot.
  {
    const z = R.z - 0.105;
    const tole = S.box(0.26, 0.24, 0.012, J, { r: 0.004, pos: [xc + 0.06, R.y - 0.02, z - 0.03] });
    const bloc = S.box(0.16, 0.14, 0.09, 'darkSteel', { r: 0.004, pos: [xc + 0.06, R.y - 0.04, z - 0.085] });
    const bobines = [-0.05, 0, 0.05].map((dx) => S.cyl(0.018, 0.07, 'black', { pos: [xc + 0.06 + dx, R.y + 0.06, z - 0.085] }));
    // Tôle de protection pliée devant le bloc, vissée, d'où sortent les deux valves (figure 4.3).
    const zt = z - 0.145, ca = [xc - 0.08, xc + 0.16], xg = (ca[0] + ca[1]) / 2;
    const pli = [[zt, R.y - 0.095], [zt, R.y + 0.05], [zt + 0.035, R.y + 0.1], [z - 0.01, R.y + 0.1]];
    const protege = S.group(
      profilX(S, [...pli, ...pli.map(([a, b]) => [a + 0.004, b - 0.004]).reverse()], ca[1] - ca[0], xg, J),
      vis(S, [ca[0] + 0.03, ca[1] - 0.03].flatMap((x) => [-0.07, 0.03].map((dy) => [x, R.y + dy, zt - 0.003])), 'z', 0.008),
      ...[[-0.05, 1], [0.07, 0.7]].map(([dx, q]) => S.group(S.box(0.07 * q, 0.05 * q, 0.02, 'black', { r: 0.004, pos: [xg + dx, R.y - 0.02, zt - 0.009] }), S.cyl(0.012 * q, 0.03, 'steel', { axis: 'z', seg: 14, pos: [xg + dx - 0.015 * q, R.y - 0.02, zt - 0.026] }), S.cyl(0.012 * q, 0.03, 'steel', { axis: 'z', seg: 14, pos: [xg + dx + 0.018 * q, R.y - 0.02, zt - 0.026] }))),
    );
    pieces.push(['G', S.group(tole, bloc, ...bobines, protege), [0.15, -0.35, -0.5]]);
  }

  // ---- H : commutateur (coffret de raccordement en acier inoxydable), à l'arrière du chariot.
  {
    const z = R.z - 0.19;
    const zh = z - 0.012, hh = 0.13, wh = 0.078, rh = 0.045;
    // Capot inox aux arêtes extérieures arrondies, joue jaune à connecteurs du côté arrière (figure 4.3).
    const coin = (cy, a0) => Array.from({ length: 6 }, (_, i) => { const a = a0 + (i / 5) * (Math.PI / 2); return [zh - wh + rh + rh * Math.cos(a), cy + rh * Math.sin(a)]; });
    const tour = [[zh + wh, R.y + 0.02 - hh], [zh + wh, R.y + 0.02 + hh], ...coin(R.y + 0.02 + hh - rh, Math.PI / 2), ...coin(R.y + 0.02 - hh + rh, Math.PI)];
    const coffret = S.group(profilX(S, tour, 0.215, xc - 0.29, I), profilX(S, tour, 0.012, xc - 0.405, J), S.box(0.006, 0.17, 0.05, 'black', { r: 0.002, pos: [xc - 0.413, R.y + 0.03, zh - 0.022] }));
    const prises = Array.from({ length: 6 }, (_, i) => S.cyl(0.012, 0.02, 'black', { axis: 'x', seg: 12, pos: [xc - 0.425, R.y - 0.06 + (i % 3) * 0.07, z - 0.03 + Math.floor(i / 3) * 0.06] }));
    const patte = S.box(0.16, 0.05, 0.14, J, { pos: [xc - 0.22, R.y + 0.02, R.z - 0.105] });
    pieces.push(['H', S.group(coffret, ...prises, patte), [-0.3, -0.3, -0.55]]);
  }

  // ---- J : flexibles du manipulateur, du bloc de valves à l'actionneur de pivotement, aux préhenseurs, à la pince
  // à cordon et au vérin de la glissière de tige.
  {
    const ct = Math.cos(theta), st = Math.sin(theta);
    /** Point du repère du bras → repère de la glissière. */
    const Br = (x, u, w) => [xc + x, py + u * ct - w * st, pz + u * st + w * ct];
    const zb = R.z - 0.19, yb = R.y + 0.035;
    const dep = (i) => [xc + 0.0 + i * 0.022, yb, zb + 0.02];
    const tuyaux = [
      flex(S, [dep(0), Br(-0.12, 0.17, -0.2), Br(-0.21, uc - 0.16, -0.21), Br(-0.22, uc - 0.004, -0.215)], 0.007),
      flex(S, [dep(1), Br(-0.1, 0.17, -0.18), Br(-0.19, uc - 0.16, -0.17), Br(-0.2, uc - 0.004, -0.165)], 0.007),
      flex(S, [dep(4), Br(0.16, 0.17, -0.18), Br(0.21, uc - 0.16, -0.17), Br(0.22, uc - 0.004, -0.165)], 0.007),
      flex(S, [dep(5), Br(0.16, 0.17, -0.2), Br(0.19, uc - 0.16, -0.21), Br(0.2, uc - 0.004, -0.215)], 0.007),
      flex(S, [dep(2), Br(0.04, 0.2, -0.22), Br(0.05, uc - 0.16, -0.12), Br(0.06, uc - 0.045, -0.02)], 0.007),
      flex(S, [dep(3), Br(0.1, 0.22, -0.24), Br(0.1, uc - 0.16, -0.14), Br(0.1, uc - 0.045, 0.02)], 0.007),
      flex(S, [dep(6), Br(0.3, 0.2, -0.26), Br(demi + 0.1, portee - 0.3, -0.16), Br(demi + 0.12, portee - 0.145, -0.04)], 0.007),
      flex(S, [[xc + 0.06, R.y - 0.115, zb], [xc + 0.13, R.y - 0.19, zb], [xc + 0.205, R.y - 0.02, zb], [xc + 0.205, py - 0.08, pz - 0.15], [xc + 0.185, py, pz - 0.095]], 0.008),
      flex(S, [[xc + 0.02, R.y - 0.115, zb], [xc - 0.05, R.y - 0.19, zb], [xc - 0.125, R.y - 0.02, zb], [xc - 0.15, py - 0.08, pz - 0.15], [xc - 0.185, py, pz - 0.095]], 0.008),
    ];
    pieces.push(['J', S.group(...tuyaux), [0.1, 0.1, -0.85]]);
  }

  // ---- T : tige de forage tenue par le manipulateur (ne fait pas partie du manipulateur).
  if (tige) {
    const x1 = demi + 0.75, x0 = x1 - C.tige.long;
    const corps = S.shell(C.tige.d / 2, C.tige.d / 2 - 0.005, C.tige.long, matiere('tige'), { axis: 'x', seg: 32, pos: [(x0 + x1) / 2, portee, 0] });
    pieces.push(['T', bras(corps), [0, 0.9, 0]]);
  }
  return pieces;
}

// ------------------------------------------------------------------ groupe de puissance, tableau de bord, bimanuelle

/** Groupe de puissance électrique PU6E (2.4.1, 9.14) : [[repère, objet, éclaté], …], posé au sol, long de x. */
export function groupePuissance(S) {
  const { A, B, C: larg } = COTE.pu6e, J = matiere('jaune'), G = matiere('anthracite');
  const pieces = [];
  const hb = 0.14, b = 0.09;
  // D : châssis à passages de fourches.
  const lisses = [-1, 1].map((k) => S.at(S.extrude([[-A / 2 + b, 0], [A / 2 - b, 0], [A / 2, b], [A / 2, hb], [-A / 2, hb], [-A / 2, b]], 0.06, G, { holes: [[[-0.45, 0.04], [-0.25, 0.04], [-0.25, 0.1], [-0.45, 0.1]], [[0.25, 0.04], [0.45, 0.04], [0.45, 0.1], [0.25, 0.1]]] }), [0, 0, k * (larg / 2 - 0.03)]));
  const fond = S.box(A - 0.1, 0.03, larg - 0.12, G, { pos: [0, hb - 0.015, 0] });
  const montants = [-1, 1].flatMap((kx) => [-1, 1].map((kz) => S.box(0.07, B - hb - 0.09, 0.05, G, { r: 0.014, pos: [kx * (A / 2 - 0.035), (B - 0.09 + hb) / 2, kz * (larg / 2 - 0.025)] })));
  const piecesD = [...lisses, fond, ...montants];
  // C : carrosserie (panneaux jaunes, bandeau gris à mi-hauteur, toit).
  const ch = 0.09, hp = (B - ch - hb - 0.06) / 2;
  // Panneaux à bords pliés, posés en saillie sur le cadre gris ; vis de serrure au bord et aux coins (figure 9.14).
  const lp = A - 0.15, yPan = (n) => hb + 0.03 + hp / 2 + n * (hp + 0.02);
  const panneaux = [-1, 1].flatMap((kz) => [0, 1].flatMap((n) => [
    S.box(lp, hp - 0.018, 0.02, J, { r: 0.006, pos: [0, yPan(n), kz * (larg / 2 - 0.01)] }),
    vis(S, [-1, 1].flatMap((a) => [-1, 1].map((b) => [a * (lp / 2 - 0.03), yPan(n) + b * (hp / 2 - 0.04), kz * (larg / 2 + 0.002)])), 'z', 0.007, 0.005),
  ]));
  const bandeaux = [-1, 1].map((kz) => S.box(A - 0.1, 0.036, 0.024, G, { r: 0.004, pos: [0, hb + 0.03 + hp + 0.005, kz * (larg / 2 - 0.012)] }));
  // Lisse haute du cadre, sous le toit.
  bandeaux.push(...[-1, 1].map((kz) => S.box(A - 0.1, 0.03, 0.04, G, { pos: [0, B - ch - 0.012, kz * (larg / 2 - 0.022)] })));
  // Toit à pans coupés (vue en bout de la figure 2.4.1), fourreaux de fourches jaunes, barres de levage aux bouts.
  const pan = [[-larg / 2, B - ch], [larg / 2, B - ch], [larg / 2 - ch * 0.8, B], [-larg / 2 + ch * 0.8, B]];
  const toit = S.group(S.at(S.extrude(pan, A - 0.14, J), [0, 0, 0], [0, Math.PI / 2, 0]), ...[-1, 1].map((k) => S.at(S.extrude(pan, 0.07, G, { bevel: 0.004 }), [k * (A / 2 - 0.039), 0, 0], [0, Math.PI / 2, 0])));
  const fourreaux = [-0.35, 0.35].map((x) => S.group(S.box(0.2, 0.008, larg + 0.004, J, { pos: [x, 0.096, 0] }), S.box(0.2, 0.008, larg + 0.004, J, { pos: [x, 0.044, 0] }), S.box(0.008, 0.06, larg + 0.004, J, { pos: [x - 0.096, 0.07, 0] }), S.box(0.008, 0.06, larg + 0.004, J, { pos: [x + 0.096, 0.07, 0] })));
  const barres = [-1, 1].map((k) => S.group(S.cyl(0.028, larg + 0.03, G, { axis: 'z', seg: 20, pos: [k * (A / 2 - 0.035), hb - 0.03, 0] }), ...[-1, 1].map((m) => S.cyl(0.02, 0.004, 'black', { axis: 'z', seg: 20, pos: [k * (A / 2 - 0.035), hb - 0.03, m * (larg / 2 + 0.016)] }))));
  const ouies = [-1, 1].flatMap((kz) => Array.from({ length: 7 }, (_, i) => S.box(0.34, 0.012, 0.004, matiere('noirMat'), { pos: [-A / 2 + 0.4, hb + 0.14 + i * 0.035, kz * (larg / 2 + 0.001)] })));
  // Fermetures quart de tour à crochet, deux par panneau, près du bout du tableau (figure 9.14).
  const charn = [-1, 1].flatMap((kz) => [-1, 1].flatMap((kx) => [0, 1].map((n) => S.group(
    S.cyl(0.015, 0.008, 'black', { axis: 'z', seg: 20, pos: [kx * (lp / 2 - 0.07), yPan(n) + hp / 2 - 0.09, kz * (larg / 2 + 0.003)] }),
    S.box(0.012, 0.05, 0.006, 'darkSteel', { r: 0.002, pos: [kx * (lp / 2 - 0.07), yPan(n) + hp / 2 - 0.125, kz * (larg / 2 + 0.005)] }),
  ))));
  const montantsHauts = S.group();
  const fondAr = S.box(0.02, B - ch - hb - 0.02, larg - 0.1, J, { pos: [-A / 2 + 0.01, (B - ch + hb) / 2, 0] });
  const cloison = S.box(0.02, B - ch - hb - 0.04, larg - 0.1, matiere('noirMat'), { pos: [A / 2 - 0.3, (B + hb) / 2, 0] });
  pieces.push(['C', S.group(...panneaux, ...bandeaux, toit, fondAr, cloison, ...ouies, ...charn, montantsHauts), [0, 0.6, 0]]);
  pieces.push(['D', S.group(...piecesD, ...fourreaux, ...barres), [0, -0.4, 0]]);
  // A : tableau de démarreur (3.2) : six voyants, quatre commandes.
  {
    const x = A / 2 - 0.1, h = 0.46, y = B - ch - 0.03 - h / 2;
    const coffret = S.box(0.2, h, larg - 0.14, J, { r: 0.008, pos: [x, y, 0] });
    const bandeauV = S.box(0.006, 0.07, 0.46, matiere('noirMat'), { pos: [x + 0.102, y + 0.13, 0] });
    const voyants = Array.from({ length: 6 }, (_, i) => S.cyl(0.013, 0.012, 'white', { axis: 'x', seg: 20, pos: [x + 0.108, y + 0.117, -0.19 + i * 0.076] }));
    // Plaques K, J, H, G ; celle de l'interrupteur principal (H) n'a pas de trou de bouton.
    const plaques = Array.from({ length: 4 }, (_, i) => S.group(S.box(0.006, 0.12, 0.07, matiere('noirMat'), { pos: [x + 0.102, y - 0.07, -0.18 + i * 0.12] }), ...(i === 2 ? [] : [S.cyl(0.015, 0.02, 'white', { axis: 'x', seg: 16, pos: [x + 0.112, y - 0.09, -0.18 + i * 0.12] })])));
    const portes = S.group(S.box(0.004, 0.006, larg - 0.18, matiere('noirMat'), { pos: [x + 0.101, y - 0.005, 0] }), ...[0.18, -0.2].map((dy) => S.box(0.012, 0.05, 0.012, 'steel', { pos: [x + 0.106, y + dy, -larg / 2 + 0.13] })), S.at(S.nameplate(0.09, 0.05), [x + 0.1005, y - 0.19, 0.2], [0, Math.PI / 2, 0]));
    // Pictogrammes imprimés (figure 3.2).
    const imprimes = [picto('voyants', 0.46, 0.07, [x + 0.1055, y + 0.13, 0], Math.PI / 2), ...['K', 'J', 'H', 'G'].map((n, i) => picto(n, 0.07, 0.12, [x + 0.1055, y - 0.07, -0.18 + i * 0.12], Math.PI / 2))];
    pieces.push(['A', S.group(coffret, bandeauV, ...voyants, ...plaques, ...imprimes, portes), [0.45, 0.2, 0]]);
  }
  // B : moteur électrique (90 kW à 1 450 tr/min), dans le bas, côté tableau ; pompes derrière.
  {
    const x = A / 2 - 0.36, y = hb + 0.3;
    const carcasse = S.cyl(0.21, 0.5, G, { axis: 'x', seg: 40, pos: [x, y, 0] });
    const ailettes = Array.from({ length: 9 }, (_, i) => S.cyl(0.222, 0.012, G, { axis: 'x', seg: 40, pos: [x - 0.2 + i * 0.05, y, 0] }));
    // Capot du ventilateur à centre bombé noir (figure 2.4.1).
    const capotV = S.group(S.lathe([[0.125, -0.05], [0.2, -0.05], [0.2, 0.038], [0.188, 0.05], [0.135, 0.05], [0.125, 0.04], [0.125, -0.05]], J, { axis: 'x', seg: 48, pos: [x + 0.3, y, 0] }), S.lathe([[0, 0], [0.126, 0], [0.12, 0.022], [0.09, 0.045], [0.05, 0.058], [0, 0.062]], matiere('noirMat'), { axis: 'x', seg: 40, pos: [x + 0.3, y, 0] }));
    const pattes = S.box(0.36, 0.05, 0.36, G, { pos: [x, hb + 0.04, 0] });
    const boite = S.box(0.16, 0.1, 0.16, G, { r: 0.01, pos: [x, y + 0.24, 0] });
    pieces.push(['B', S.group(carcasse, ...ailettes, capotV, pattes, boite), [0.7, -0.1, 0]]);
  }
  // E : raccordement de cloison (manuel RHS, 12 ; repères de la photo : P1, T, WD, CI, CO, eau), au bout opposé au tableau.
  {
    const xb = -A / 2 - 0.006;
    const plaque = S.box(0.008, 0.52, 0.34, matiere('zingue'), { r: 0.003, pos: [xb, 0.5, 0.12] });
    const prises = RACCORDS_PU.map(([nom, y, z, r]) => S.group(
      S.cyl(r * 1.5, 0.014, 'steel', { axis: 'x', seg: 6, pos: [xb - 0.01, y, z] }),
      S.cyl(r * 1.25, 0.05, nom.startsWith('eau') || nom[0] === 'C' ? matiere('laiton') : 'steel', { axis: 'x', seg: 20, pos: [xb - 0.04, y, z] }),
      S.cyl(r * 1.45, 0.016, 'steel', { axis: 'x', seg: 20, pos: [xb - 0.05, y, z] }),
    ));
    pieces.push(['E', S.group(plaque, ...prises), [-0.45, 0, 0]]);
  }
  return pieces;
}
/** Raccords de la cloison du groupe de puissance : [nom, y, z, rayon du flexible] (bout −x du groupe). */
export const RACCORDS_PU = [['P1', 0.7, 0.2, 0.019], ['T', 0.59, 0.2, 0.019], ['WD', 0.49, 0.2, 0.011], ['CI', 0.4, 0.2, 0.011], ['CO', 0.31, 0.2, 0.011], ['LS', 0.7, 0.07, 0.008], ['eau entrée', 0.42, 0.05, 0.013], ['eau sortie', 0.31, 0.05, 0.013]];

/** Tableau de bord sur son pied (3.1) : [[repère, objet, éclaté], …]. Face de l'opérateur vers +z. */
export function tableauBord(S) {
  const J = matiere('jaune'), Gv = matiere('galva');
  const pieces = [];
  // E : pied réglable en hauteur — deux béquilles, traverse, colonne.
  {
    const tubes = [
      S.tube([[-0.32, 0.03, 0.28], [-0.26, 0.3, 0.1], [0.26, 0.3, 0.1], [0.32, 0.03, 0.28]], 0.024, Gv, { sharp: true, radial: 14 }),
      S.rod([0, 0.3, 0.1], [0, 0.03, -0.3], 0.024, Gv, 14),
      S.rod([0, 0.3, 0.1], [0, 0.98, 0], 0.027, Gv, 16),
    ];
    const semelles = [[-0.32, 0.28], [0.32, 0.28], [0, -0.3]].map(([x, z]) => S.cyl(0.055, 0.012, Gv, { seg: 24, pos: [x, 0.006, z] }));
    const bague = S.cyl(0.036, 0.06, 'darkSteel', { pos: [0, 0.62, 0.03] });
    pieces.push(['E', S.group(...tubes, ...semelles, bague), [0, -0.35, 0]]);
  }
  // Pupitre jaune à dessus noir, incliné vers l'opérateur ; l'écran est dressé à l'arrière dans sa coque jaune (photo).
  const pupitre = S.group();
  pupitre.position.set(0, 1.04, 0.02);
  pupitre.rotation.x = 12 * DEG;
  const dans = (o) => { const g = S.group(o); g.position.copy(pupitre.position); g.rotation.copy(pupitre.rotation); return g; };
  const N = matiere('noirMat');
  const ye = 0.3, ze = -0.15, incl = -10 * DEG; // centre et inclinaison de l'écran
  const ecr = (...o) => S.at(S.group(...o), [0, ye, ze], [incl, 0, 0]);
  const coffre = S.group(
    S.box(0.42, 0.14, 0.32, J, { r: 0.014 }), S.box(0.4, 0.006, 0.3, N, { pos: [0, 0.071, 0] }),
    // Coque arrière de l'écran et ses deux montants.
    ecr(S.box(0.47, 0.43, 0.02, J, { r: 0.012, pos: [0, 0, -0.035] }), S.box(0.03, 0.43, 0.06, J, { r: 0.006, pos: [-0.235, 0, -0.01] }), S.box(0.03, 0.43, 0.06, J, { r: 0.006, pos: [0.235, 0, -0.01] })),
    // Poignée de transport, sur le côté.
    S.tube([[0.215, 0.02, 0.1], [0.262, 0.02, 0.1], [0.262, 0.02, -0.1], [0.215, 0.02, -0.1]], 0.008, N, { sharp: true, radial: 10 }),
    // Bouton d'essai en façade (rouge, photo) et plaque.
    S.box(0.045, 0.045, 0.006, matiere('rouge'), { r: 0.004, pos: [-0.13, -0.02, 0.162] }), S.at(S.nameplate(0.07, 0.03), [0.1, -0.03, 0.1605]),
  );
  pieces.push(['G', dans(coffre), [0, 0, -0.4]]);
  // A : écran tactile — cadre noir, dalle claire, tuiles, rangée de touches (affichage suggéré, non reproduit).
  {
    const tuiles = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) tuiles.push(S.box(0.062, 0.062, 0.002, matiere((i + j) % 3 === 0 ? 'ecran' : 'tuile'), { pos: [-0.06 + i * 0.07, 0.105 - j * 0.07, 0.028] }));
    const colonne = Array.from({ length: 6 }, (_, i) => S.box(0.022, 0.022, 0.002, matiere('ecran'), { pos: [-0.15, 0.13 - i * 0.034, 0.028] }));
    const touches = Array.from({ length: 6 }, (_, i) => S.box(0.024, 0.016, 0.003, matiere('ecran'), { r: 0.002, pos: [-0.075 + i * 0.03, -0.172, 0.026] }));
    const voyants = [0, 1, 2].map((i) => S.cyl(0.006, 0.003, i ? 'white' : 'green', { axis: 'z', seg: 12, pos: [0.2, 0.1 - i * 0.03, 0.026] }));
    pieces.push(['A', dans(ecr(S.box(0.44, 0.4, 0.05, N, { r: 0.01 }), S.box(0.36, 0.29, 0.003, matiere('ecranFond'), { pos: [0, 0.025, 0.0245] }), ...tuiles, ...colonne, ...touches, ...voyants)), [0, 0.45, 0]]);
  }
  // B : bouton de réglage ; C : levier de commande ; D : arrêt d'urgence.
  pieces.push(['B', dans(S.group(S.cyl(0.034, 0.032, 'black', { seg: 28, r2: 0.03, pos: [-0.11, 0.09, 0.0] }), S.cyl(0.044, 0.008, 'black', { seg: 28, pos: [-0.11, 0.076, 0.0] }), S.box(0.004, 0.004, 0.02, 'white', { pos: [-0.11, 0.107, -0.018] }))), [-0.25, 0.3, 0.2]]);
  pieces.push(['C', dans(S.group(S.cyl(0.042, 0.008, 'steel', { seg: 24, pos: [0.12, 0.076, 0.0] }), S.cyl(0.032, 0.035, 'rubber', { r2: 0.013, pos: [0.12, 0.097, 0.0] }), S.cyl(0.01, 0.07, 'black', { pos: [0.12, 0.15, 0.0] }), S.cyl(0.02, 0.06, 'black', { r2: 0.016, seg: 20, pos: [0.12, 0.2, 0.0] }), S.ball(0.016, 'black', { pos: [0.12, 0.232, 0.0] }))), [0.3, 0.3, 0.2]]);
  pieces.push(['D', dans(S.group(S.cyl(0.036, 0.014, J, { seg: 28, pos: [0.0, 0.08, 0.09] }), S.cyl(0.02, 0.02, 'darkSteel', { seg: 20, pos: [0.0, 0.092, 0.09] }), S.cyl(0.03, 0.016, matiere('rouge'), { seg: 28, r2: 0.022, pos: [0.0, 0.108, 0.09] }))), [0, 0.3, 0.4]]);
  // F : extincteur, sur le support du tableau (manuel RHS, 6.2.1).
  pieces.push(['F', S.group(S.cyl(0.05, 0.3, matiere('rouge'), { seg: 28, pos: [0.1, 0.72, 0.1] }), S.cyl(0.05, 0.03, matiere('rouge'), { seg: 28, r2: 0.02, pos: [0.1, 0.885, 0.1] }), S.cyl(0.018, 0.04, 'darkSteel', { pos: [0.1, 0.92, 0.1] }), S.box(0.02, 0.012, 0.08, 'black', { pos: [0.1, 0.945, 0.12] }), S.box(0.1, 0.03, 0.012, 'darkSteel', { pos: [0.05, 0.75, 0.07] })), [0.4, 0, 0.3]]);
  return pieces;
}

/** Panneau de commande à deux mains et pédale (manuel RHS, 7.1 et 7.3) : [[repère, objet, éclaté], …]. */
export function bimanuelle(S) {
  const N = matiere('noirMat');
  const pieces = [];
  const N2 = N.clone();
  N2.side = THREE.DoubleSide;
  const y = 0.95;
  const pied = S.group(S.box(0.4, 0.008, 0.4, N, { r: 0.002, pos: [0, 0.004, 0] }), S.box(0.05, y - 0.06, 0.03, N, { pos: [0, (y - 0.06) / 2, 0] }), S.box(0.14, 0.01, 0.1, N, { pos: [0, y - 0.06, 0.01] }));
  /** Dans le repère du boîtier, incliné vers l'opérateur (photo). */
  const incline = (...o) => S.at(S.group(...o), [0, y, 0], [18 * DEG, 0, 0]);
  const boitier = S.group(S.box(0.3, 0.085, 0.13, N, { r: 0.008 }), S.box(0.56, 0.012, 0.13, N, { r: 0.003, pos: [0, -0.045, 0] }), S.at(S.nameplate(0.05, 0.025), [0.09, 0, 0.0655]));
  pieces.push(['C', S.group(pied, incline(boitier)), [0, -0.3, 0]]);
  // A : arrêt d'urgence, au milieu.
  pieces.push(['A', incline(S.cyl(0.034, 0.012, matiere('jaune'), { seg: 24, pos: [0, 0.048, 0] }), S.cyl(0.018, 0.02, 'darkSteel', { seg: 18, pos: [0, 0.06, 0] }), S.cyl(0.028, 0.016, matiere('rouge'), { seg: 24, r2: 0.02, pos: [0, 0.075, 0] })), [0, 0.3, 0]]);
  // B : deux boutons opérateur, chacun sous sa coupole de protection (à actionner des deux mains).
  for (const k of [-1, 1]) {
    const x = k * 0.215;
    const bouton = S.group(S.cyl(0.04, 0.012, N, { seg: 24, pos: [x, -0.033, 0] }), S.cyl(0.03, 0.03, N, { seg: 24, r2: 0.026, pos: [x, -0.012, 0] }));
    // Coupole : quart de sphère ouvert vers l'opérateur.
    const coupole = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 12, Math.PI, Math.PI, 0, Math.PI / 2), N2);
    coupole.position.set(x, -0.04, 0);
    const bord = S.at(S.torus(0.085, 0.004, N, { axis: 'y' }), [x, -0.039, 0]);
    pieces.push(['B', incline(bouton, coupole, bord), [k * 0.25, 0.25, 0]]);
  }
  // P : pédale d'arrêt des fonctions automatiques, posée au sol.
  pieces.push(['P', S.group(S.box(0.1, 0.02, 0.2, N, { r: 0.004, pos: [0.42, 0.01, 0.1] }), S.at(S.box(0.09, 0.016, 0.17, matiere('rouge'), { r: 0.004 }), [0.42, 0.045, 0.1], [-8 * DEG, 0, 0]), cab(S, [[0.42, 0.022, 0.0], [0.4, 0.012, -0.14], [0.2, 0.012, -0.2], [0.04, 0.02, -0.05], [0.035, 0.45, -0.03], [0.05, y - 0.055, -0.02]], 0.005)), [0.3, 0, 0.2]]);
  return pieces;
}

// ------------------------------------------------------------------ assemblages

const poser = (api, pieces) => pieces.forEach(([ref, o, e]) => api.part(ref, o, e));
const unir = (S, pieces, pos = null, rotY = 0) => {
  const g = S.group(...pieces.map((p) => p[1]));
  if (pos) g.position.set(...pos);
  g.rotation.y = rotY;
  return g;
};

/** Place des unités autour de la foreuse (4.1.1) : position et rotation autour de la verticale. */
const PLACE = { pu: [[-0.4, 0, 3.0], Math.PI], tableau: [[-2.6, 0, -2.5], Math.PI * 0.85], bimanuelle: [[-1.7, 0, -2.6], Math.PI * 0.95] };
const versMonde = ([pos, a], [x, y, z]) => [pos[0] + x * Math.cos(a) + z * Math.sin(a), pos[1] + y, pos[2] - x * Math.sin(a) + z * Math.cos(a)];

/**
 * Liaisons entre les unités, dans le repère du monde : faisceau sous gaine spiralée jaune de la foreuse au groupe de
 * puissance (pression P1, retour T, LS, eau, câble), câble du tableau de bord, câble de la commande bimanuelle.
 */
function liaisons(S, P) {
  const C = COTE, x0 = C.capot.x0, y0 = C.capot.y0, z0 = C.capot.z0;
  const pu = (p) => versMonde(PLACE.pu, p), tb = (p) => versMonde(PLACE.tableau, p), bm = (p) => versMonde(PLACE.bimanuelle, p);
  const xb = -C.pu6e.A / 2 - 0.07;
  const F = pu([xb - 0.6, 0.16, 0.06]);
  const jaune = gaine(S, [[x0 - 0.03, y0 + 0.12, z0 + 0.2], [x0 - 0.16, y0 + 0.08, z0 + 0.3], [-0.2, 0.075, 0.82], [-0.45, 0.062, 1.3], [-0.2, 0.062, 1.9], [0.45, 0.062, 2.15], [0.95, 0.062, 2.3], [1.3, 0.065, 2.55], [1.38, 0.085, 2.85], F], 0.058, matiere('gaineJaune'), { serree: true });
  const manchon = S.shell(0.068, 0.05, 0.07, 'black', { axis: 'x', seg: 28, pos: F });
  const versPU = RACCORDS_PU.filter(([nom]) => ['P1', 'T', 'LS', 'eau sortie'].includes(nom)).map(([, y, z, r], i) => flex(S, [F, pu([xb - 0.3, (y + 0.2) / 2, z * 0.8 + 0.02]), pu([xb - 0.12, y, z]), pu([xb, y, z])], r * 0.8));
  const cablePU = cab(S, [F, pu([xb - 0.3, 0.2, -0.1]), pu([xb - 0.1, 0.12, -0.3]), pu([xb + 0.07, 0.18, -0.36])], 0.009);
  // Câble du tableau de bord : le long du pied, lové au sol, puis autour de l'arrière du patin jusqu'à la prise du capot.
  const centre = tb([0.55, 0, 0.35]);
  const cableTB = cab(S, [tb([0, 0.96, 0.05]), tb([0.03, 0.6, 0.07]), tb([0.06, 0.25, 0.12]), tb([0.2, 0.02, 0.3]), ...love(centre[0], centre[2], 0.2, 2.6), [-2.3, 0.012, -1.3], [-1.95, 0.012, -0.2], [-1.75, 0.012, 0.55], [-1.1, 0.012, 0.85], [-0.3, 0.02, 0.8], [x0 - 0.1, 0.2, z0 + 0.1], [x0 - 0.02, y0 + 0.305, z0 + 0.05]], 0.0075);
  // Câble de la commande bimanuelle, jusqu'au coffret de raccordement du manipulateur.
  const G = (x, y, z) => P.monde(x, y, z), R = C.rhs, xc = -1.35;
  const cableBM = cab(S, [bm([-0.03, 0.9, -0.02]), bm([-0.035, 0.45, -0.03]), bm([-0.05, 0.03, -0.06]), [-1.45, 0.012, -1.95], [-1.3, 0.012, -1.2], [-1.35, 0.35, -0.8], G(xc - 0.62, R.y - 0.12, R.z - 0.3), G(xc - 0.43, R.y + 0.08, R.z - 0.19)], 0.006);
  return S.group(jaune, manchon, ...versPU, cablePU, cableTB, cableBM);
}

/** P01 : la place de forage — foreuse à plat avec son manipulateur, groupe de puissance, tableau de bord, bimanuelle. */
export function P01(api) {
  const { S } = api;
  const { pieces, P } = uniteForage(S, { ...POSE_PLAT, tete: -0.3, poulieRepliee: true });
  api.part('1', S.group(...pieces.map((p) => p[1])), [0, 0, 0.9]);
  const rhs = unir(S, manipulateur(S), [P.pivot[0], P.pivot[1], 0]);
  api.part('2', rhs, [0, 0.3, -1.1]);
  // Disposition des unités (4.1.1) : groupe de puissance d'un côté, opérateur de l'autre, hors de la zone de danger.
  api.part('3', unir(S, groupePuissance(S), ...PLACE.pu), [0, 0, 0.8]);
  api.part('4', unir(S, tableauBord(S), ...PLACE.tableau), [-0.5, 0, -0.5]);
  api.part('5', unir(S, bimanuelle(S), ...PLACE.bimanuelle), [0.2, 0, -0.7]);
  api.part('6', S.group(liaisons(S, P), liaisonsRHS(S, P)), [0, 0.5, 0]);
  return { view: { dir: [-0.62, 0.42, -0.66] } };
}

/** P02 : unité de forage, glissière inclinée, console murale au sol, jambes arrière posées (figure 2.4), manipulateur monté. */
export function P02(api) {
  const { S } = api;
  const { pieces, P } = uniteForage(S, { ...POSE_INCLINEE, jambes: true });
  poser(api, pieces);
  const rhs = unir(S, manipulateur(S), [P.pivot[0], P.pivot[1], 0]);
  rhs.rotation.z = -P.incl;
  api.part('16', rhs, [0, 0.2, -1.0]);
  api.part('17', liaisonsRHS(S, P), [-0.2, 0, -0.6]);
  return { view: { dir: [0.45, 0.35, 0.82] } };
}

/** P03 : manipulateur de tiges RHS seul, tige en main (figure 4.3 du manuel RHS). */
export function P03(api) {
  for (const [ref, o, e] of manipulateur(api.S)) {
    const g = api.S.group(o);
    g.position.set(1.4, 0.3, 0.4);
    api.part(ref, g, e);
  }
  return { view: { dir: [-0.6, 0.45, -0.66] } };
}

export function P04(api) {
  poser(api, groupePuissance(api.S));
  return { view: { dir: [0.75, 0.35, 0.56] } };
}

export function P05(api) {
  poser(api, tableauBord(api.S));
  return { view: { dir: [0.35, 0.3, 0.89] } };
}

export function P06(api) {
  poser(api, bimanuelle(api.S));
  return { view: { dir: [0.3, 0.45, 0.84] } };
}

export default { P01, P02, P03, P04, P05, P06 };
