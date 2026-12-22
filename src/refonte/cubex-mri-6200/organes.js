// Cubex 6200 : organes communs avec la 5200 refaite (mât, moteur et pompes, bancs, coffrets, phares), repris de
// src/refonte/cubex-mri-5200/ et remis à leur place sur la plaque de la 6200, d'après ses bossages (page F07).
// Repère de P01 (mètres) : x vers le mât, y vers le haut, z positif à droite ; sol à y = 0.
import { S, THREE, M, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, pliage, vis, tourne, soud, versAxe, m4 } from '../cubex-mri-5200/outils.js';
import { F09, BANC, LACET, COFFRET } from '../cubex-mri-5200/plancher.js';
import { PORTS } from '../cubex-mri-5200/moteur.js';
import { PM } from '../cubex-mri-5200/tete.js';
import { withFinish, mat } from '../../viewer/materials.js';
import { prise, prisePosee } from '../_commun/raccords.js';
import { banc } from './banc.js';

const mats = new Map();
function teinte(nom, color, fin = 'paintDark', o = {}) {
  if (!mats.has(nom)) { const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o }); m.name = nom; mats.set(nom, withFinish(m, fin)); }
  return mats.get(nom);
}
export const C = {
  get mat() { return teinte('matGrisNoir', 0x34373a, 'paint', { roughness: 0.52 }); },
  get table() { return teinte('tableGrise', 0x63676a, 'paint', { roughness: 0.55 }); },
  get moteur() { return teinte('moteurGris', 0x9ea3a6, 'paintSatin'); },
  get moteurF() { return teinte('fonteGrise', 0x8f9497, 'paint', { roughness: 0.6, clearcoat: 0.2 }); },
  get air() { return teinte('boyauAirGris', 0x8f8f88, 'rubber', { roughness: 0.7, clearcoat: 0.1 }); },
  get spirale() { return teinte('gaineSpirale', 0x1c1d1f, 'plastic', { roughness: 0.42 }); },
  get jaune() { return teinte('tigeJaune', 0xd6ab16, 'paint'); },
};
/** Change la matière des maillages d'après son nom. */
export function repeindre(o, table) { o.traverse((c) => { if (c.isMesh && table[c.material.name]) c.material = table[c.material.name]; }); return o; }
const chercher = (o, ref) => o.children.filter((c) => c.userData.partRef === String(ref));

// ------------------------------------------------------------------ plaque et bossages (page F07, P03 + [1.595, 0.7804, 0])
export const PLAQUE = { x: 1.595, y: 0.7804 };
export const HAUT = { moteur: 0.0254, banc: 0.0826 };   // hauteur des bossages 6 (moteur) et 2 (supports) au-dessus de la plaque

// ------------------------------------------------------------------ mât
/** Pied du mât vertical, course d'extension : la table F17 vient en face des rails de la glissière. */
export const MAT = { x: 3.7165, y: 0.072, monte: 0.52 };
export const mm = ([x, y, z]) => [MAT.x + x, MAT.y + y, z];
export const AXE_TIGE = MAT.x + 0.522;
// Tables refermées sur la tige : chaque table tourne de 56,3° autour de son axe (0,1 ; ±0,347), le vérin de table sort d'autant,
// les demi-fourrures avancent de 50 mm au bout de leur vérin.
const AX = [0.1, 0.347], FERME = Math.atan2(0.158, 0.52) + Math.atan2(0.347, 0.422), AV = 0.05;
const ferme = (s) => new THREE.Matrix4().makeTranslation(AX[0], 0, s * AX[1]).multiply(new THREE.Matrix4().makeRotationY(s * FERME)).multiply(new THREE.Matrix4().makeTranslation(-AX[0], 0, -s * AX[1]));
const AVEC = new Set(['12', '26', '3', '8', '7', '11', '1', '6', '9', '5', '10', '14', '15', '16']);
function verinTable(s) {
  const A = [-0.157, 0.14], q = V([0.016, 0, 0.395]).applyMatrix4(ferme(1)), d = [q.x - A[0], q.z - A[1]], L = Math.hypot(...d), F = 0.308;
  const g = G(T(S.cyl(0.031, F * 0.6, 'black', { seg: 30 }), [0, F * 0.38, 0]), T(S.cyl(0.034, 0.02, 'black', { seg: 30 }), [0, F * 0.68, 0]), T(S.cyl(0.0145, L - F * 0.66, 'chrome', { seg: 20 }), [0, (L + F * 0.66) / 2, 0]),
    T(S.ring(0.026, 0.0165, 0.05, 'black', { axis: 'x', seg: 26 }), [0, 0, 0]), T(S.ring(0.026, 0.0165, 0.055, 'steel', { axis: 'x', seg: 26 }), [0, L, 0]), ...[0.2, 0.6].map((k) => T(S.nut(0.022, 0.014, 'zinc', { axis: 'x' }), [0.036, F * k, 0])));
  versAxe([A[0], 0.23, A[1]], [d[0], 0, d[1]]).decompose(g.position, g.quaternion, g.scale);
  const o = G(g); if (s < 0) o.scale.z = -1;
  return fondre(o);
}
function fermer(F15) {
  const c = new THREE.Vector3(), bx = new THREE.Box3();
  for (const o of F15.children) {
    const r = o.userData.partRef, s = bx.setFromObject(o).getCenter(c).z > 0 ? 1 : -1;
    if (r === '20') { const n = verinTable(s); o.clear(); o.add(...n.children); continue; }
    if (!AVEC.has(r)) continue;
    const m = ferme(s);
    if (r === '3' || r === '8' || (r === '7' && Math.abs(c.z) < 0.66)) {
      // avance vers la tige : translation (ou allongement du vérin 8) le long de l'axe de la fourrure
      const d = V([0.891, 0, -s * 0.454]);
      if (r !== '8') m.multiply(new THREE.Matrix4().makeTranslation(d.x * AV, 0, d.z * AV));
      else { const [x, z] = uv(0, 0.327, s), a = Math.atan2(-d.z, d.x), R = new THREE.Matrix4().makeRotationY(a); m.multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(R).multiply(new THREE.Matrix4().makeScale(1 + AV / 0.155, 1, 1)).multiply(R.clone().invert()).multiply(new THREE.Matrix4().makeTranslation(-x, 0, -z)); }
    }
    if (r === '8') { const g = new THREE.Group(); g.add(...o.children); g.matrixAutoUpdate = false; g.matrix.copy(m); const n = fondre(g); o.add(...n.children); } else {
      m.multiply(o.matrix.compose(o.position, o.quaternion, o.scale)); m.decompose(o.position, o.quaternion, o.scale);
      o.userData.basePos = o.position.clone();
    }
  }
}
export function mat6200(api) {
  const g = api.sub('F14', { monte: MAT.monte });
  g.traverse((q) => { if (q.userData.assemblyId === 'F15') { fermer(q); for (const p of q.children) p.userData.table = ['12', '26', '1', '3'].includes(p.userData.partRef); } });
  for (const c of g.children) {
    const r = c.userData.partRef;
    if (r === '1' || r === '2') continue;                         // tête et fourche rouges
    c.traverse((p) => { if (p.userData.table) repeindre(p, { red: C.table, grey: C.table }); });
    repeindre(c, { red: C.mat });
  }
  const b = fondre(berceau()); b.position.set(-MAT.x, MAT.monte - MAT.y, 0); g.add(b);
  g.position.set(MAT.x, MAT.y - MAT.monte, 0);
  return g;
}
/** Berceau : tôle de 1 po boulonnée aux platines des quatre patins de la glissière, bride ronde de la table du mât, voiles. */
export function berceau() {
  const x1 = MAT.x - 0.2692, x0 = x1 - 0.0254, yc = MAT.y - MAT.monte + 1.636, m = C.mat;
  const g = G(tx(conge([[-0.395, 0.655, 0.02], [0.395, 0.655, 0.02], [0.395, 1.06, 0.05], [0.235, 1.36, 0.06], [0.12, 1.425, 0.05], [-0.12, 1.425, 0.05], [-0.235, 1.36, 0.06], [-0.395, 1.06, 0.05]]), 0.0254, m, { x: (x0 + x1) / 2, bevel: 0.0015 }),
    T(S.shell(0.192, 0.07, 0.016, m, { axis: 'x', seg: 56 }), [x0 - 0.008, yc, -0.008]), T(S.weldRing(0.193, 0.007, m, { axis: 'x' }), [x0 - 0.001, yc, -0.008]),
    vis(arc(0, 0, 0.157, 15, 345, 11).map(([a, b]) => [x0 - 0.016, yc + a, -0.008 + b]), 0.0143, { axis: '-x' }));
  for (const s of [1, -1]) g.add(tz(conge([[x0, 1.06], [x0 - 0.1, 1.06, 0.015], [x0 - 0.1, 1.09, 0.03], [x0, 1.3]]), 0.0127, m, { z: s * 0.235 }), soud([[x0 - 0.002, 1.065, s * 0.243], [x0 - 0.002, 1.285, s * 0.243]], 0.007, m));
  return g;
}
/** Tige de forage jaune : emmanchée dans le raccord d'usure de la tête, descend par les tables jusqu'au sol. */
export function tige() {
  const y1 = MAT.y + 1.392, R = 0.0445;
  return fondre(tourne([[0, 0.0], [R - 0.004, 0.0], [R, 0.004], [R, 0.16], [0.0405, 0.166], [0.0405, y1 - 0.13], [R, y1 - 0.124], [R, y1 - 0.035], [0.0405, y1 - 0.031]], C.jaune, 'y', [AXE_TIGE, 0, 0], 48),
    tourne([[0.0405, y1 - 0.032], [0.043, y1 - 0.03], [0.043, y1 + 0.012], [0, y1 + 0.014]], 'steel', 'y', [AXE_TIGE, 0, 0], 40),
    ...[0, PI].map((a) => T(S.box(0.012, 0.055, 0.045, 'steel', { r: 0.002 }), [AXE_TIGE + Math.cos(a) * 0.0385, y1 - 0.08, 0])));
}

// ------------------------------------------------------------------ moteur 37 kW et pompes
/** 5200 : 115 HP ; 6200 : 37 kW (50 HP, bâti 326T, fiche) : 0,8 de la taille, pattes de 12 × 12 1/2 po sur les bossages 6. */
const EM = 0.8, CM = [PLAQUE.x - 0.4835, PLAQUE.y + HAUT.moteur, -0.2005];
export const POSE_MOTEUR = new THREE.Matrix4().makeTranslation(...CM).multiply(new THREE.Matrix4().makeScale(EM, EM, EM)).multiply(new THREE.Matrix4().makeTranslation(-0.112, -0.8605, 0.2));
export function moteur6200(api) {
  const g = api.sub('F10');
  for (const r of [1, 2, 3, 4]) for (const c of chercher(g, r)) g.remove(c);   // pas de compresseur : pas de poulie
  g.userData.parts = g.userData.parts.filter((c) => c.parent === g);
  repeindre(g, { blue: C.moteur, fonteBleue: C.moteurF });
  POSE_MOTEUR.decompose(g.position, g.quaternion, g.scale);
  return g;
}
export const prisePompe = (cle) => prisePosee(prise(PORTS[cle].p, PORTS[cle].d), POSE_MOTEUR);

// ------------------------------------------------------------------ bancs de distribution, coffrets, électrovalves
const BASE = 0.9265;                                              // dessous du support au repère de la 5200
const cale = (p, a, mir) => new THREE.Matrix4().makeTranslation(p[0], PLAQUE.y + HAUT.banc - BASE, p[1]).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeScale(mir ? -1 : 1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-0.03, 0, 0.105));
/** Poses : 0 mise en place (à gauche, en miroir : orifices vers le mât), 1 forage (à droite) ; quatre bossages 2 chacune. */
export const POSE = [cale([PLAQUE.x + 0.361, -0.454], rad(153.4), true), cale([PLAQUE.x + 0.305, 0.511], rad(21.6), false)];
const INV = [0, 1].map((k) => m4([BANC[k][0], 0, BANC[k][1]], [0, LACET, 0]).invert());
const MIR = new THREE.Matrix4().makeTranslation(COFFRET[0], 0, 0).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-COFFRET[0], 0, 0));
/** Orifice d'un banc : tranche i (0 en bas), voie a ou b ; ou 'P', 'T' sur les semelles du bas et du haut. */
export function priseBanc(k, i, voie) {
  const p = i === 'P' ? [0.0595, 0.965, -0.09] : i === 'T' ? [0.0595, 1.3805, -0.09] : [0.088, 0.985 + 0.0545 * (i + 0.5), voie === 'b' ? -0.115 : -0.055];
  return prisePosee(prise(p, [1, 0, 0]), POSE[k]);
}
/** Prise du câble de console sous le coffret de mise en place. */
export const PRISE_COFFRET = () => prisePosee(prise([COFFRET[0] + 0.02, COFFRET[1] - 0.175, COFFRET[2] + 0.055], [0, -1, 0]), POSE[0]);
/** Organes de F09 de la 5200, pris un par un et reposés. */
export function bancs() {
  const pris = new Map(), VEUT = { 19: 0, 10: 0, 18: 0, 14: 1, 9: 1, 11: 1, 12: 1, 13: 1 };   // 20 et 16 : banc.js
  F09({ part(ref, o) { if (ref in VEUT) { if (!pris.has(ref)) pris.set(ref, []); pris.get(ref).push(o); } return o; }, sub: () => new THREE.Group() }, { aspiration: false, boyaux: false });
  const out = {};
  for (const [ref, l] of pris) {
    const k = VEUT[ref];
    out[ref] = l.map((o) => {
      const g = G(o), m = POSE[k].clone(); if (ref === 10) m.multiply(MIR);
      m.multiply(INV[k]); g.matrixAutoUpdate = false; g.matrix.copy(m);
      return fondre(g);
    });
  }
  for (const [ref, k] of [[20, 0], [16, 1]]) { const g = G(banc(7)); g.matrixAutoUpdate = false; g.matrix.copy(POSE[k]); out[ref] = [fondre(g)]; }
  return out;
}

// ------------------------------------------------------------------ phares
/** Phare à DEL sur étrier, face vers l'avant ; y : dessus de la tôle qui le porte. */
export function phare([x, y, z]) {
  return fondre(T(G(
    tourne([[0, -0.062], [0.012, -0.062], [0.03, -0.05], [0.055, -0.022], [0.0585, 0], [0.055, 0.004], [0, 0.004]], 'black', 'x', undefined, 40),
    T(tourne([[0, 0.004], [0.051, 0.004], [0.048, 0.009], [0.025, 0.014], [0, 0.0155]], 'lamp', 'x', undefined, 40)), T(S.torus(0.0555, 0.0038, 'chrome', { axis: 'x' }), [0.003, 0, 0]),
    tx(pliage([[-0.066, 0.004], [-0.066, -0.076], [0.066, -0.076], [0.066, 0.004]], 0.004, 0.02), 0.026, 'black', { x: -0.022 }),
    ...[1, -1].map((s) => T(S.nut(0.016, 0.01, 'zinc', { axis: 'z' }), [-0.022, 0, s * 0.071])), vis([[-0.022, -0.074, 0]], 0.0095),
    ...Array.from({ length: 5 }, (_, k) => T(S.ring(0.046 - k * 0.005, 0.022 - k * 0.002, 0.0026, 'black', { axis: 'x' }), [-0.034 - k * 0.006, 0, 0]))), [x, y + 0.078, z]));
}

// ------------------------------------------------------------------ orifices du mât
/** Platine de jonction 23 du mât : raccords traversants, dessus et dessous. */
export const CONSOLE = [[-0.045, -0.47], [-0.045, -0.4], [-0.09, -0.4], [-0.09, -0.35], [-0.045, -0.35], [-0.09, -0.47]];
export const consoleBas = (i) => prise(mm([CONSOLE[i][0], 1.9786, CONSOLE[i][1]]), [0, -1, 0]);
export const consoleHaut = (i) => prise(mm([CONSOLE[i][0], 1.9914, CONSOLE[i][1]]), [0, 1, 0]);
export const priseTete = PM.map(({ p, d }) => prise(mm(p), d));                  // 0, 1 : moteur droit ; 2, 3 : moteur gauche
export const priseAir = () => prise(mm([0.522, 2.035, -0.065]), [0, 0, -1]);
export const priseAvance = [1.06, 2.16].map((y) => prise(mm([0.097, y, -0.035]), [1, 0, 0]));
export const priseAppui = [0.3, 2.97].map((y) => prise(mm([0.007, y, 0.51]), [1, 0, 0]));
export const priseExtension = [1.05, 1.83].map((y) => prise([MAT.x - 0.2345, y + MAT.y - MAT.monte, 0.46 + 0.067], [0, 0, 1]));
// Tables : même plan que table() de mat.js (u le long de la face d'accouplement, v vers l'intérieur).
function uv(u, v, s) { return [0.62 + u * 0.454 - v * 0.891, s * (0.505 + u * 0.891 + v * 0.454)]; }
const surTable = (u, y, v, s) => { const [x, z] = uv(u, v, s), p = V([x, y, z]).applyMatrix4(ferme(s)); return prise(mm(p.toArray()), [0, 1, 0]); };
/** Vérins de la plaque de retenue (table gauche) : k = 1, -1 ; voie 0, 1. */
export const priseRetenue = (k, voie) => surTable(k * 0.118, 0.3735, 0.318 - 0.2 * [0.37, 0.55][voie], -1);
/** Vérin de la fourrure de centrage, table droite. */
export const priseCentreur = (voie) => surTable(0, 0.325, 0.327 - 0.205 * [0.37, 0.55][voie], 1);
export { S, THREE, M, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, vis, tourne, soud, versAxe, mat };
