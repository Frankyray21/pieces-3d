// Cubex 6200 : organes communs avec la 5200 refaite (mât, moteur et pompes, bancs, coffrets, phares), repris de
// src/refonte/cubex-mri-5200/ et remis à leur place sur la plaque de la 6200, d'après ses bossages (page F07).
// Repère de P01 (mètres) : x vers le mât, y vers le haut, z positif à droite ; sol à y = 0.
import { S, cordonRond, THREE, M, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, pliage, vis, tourne, tuyau, soud, versAxe, m4, imprime } from '../cubex-mri-5200/outils.js';
import { F09, BANC, LACET, COFFRET, orifice } from '../cubex-mri-5200/plancher.js';
import { F11 } from '../cubex-mri-5200/reservoir.js';
import { PORTS } from '../cubex-mri-5200/moteur.js';
import { PM } from '../cubex-mri-5200/tete.js';
import { withFinish, mat } from '../../viewer/materials.js';
import { prise, prisePosee } from '../_commun/raccords.js';
import { chromer } from './chrome.js';

const mats = new Map();
function teinte(nom, color, fin = 'paintDark', o = {}) {
  if (!mats.has(nom)) { const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o }); m.name = nom; mats.set(nom, withFinish(m, fin)); }
  return mats.get(nom);
}
export const C = {
  get air() { return teinte('boyauAirGris', 0x8f8f88, 'rubber', { roughness: 0.7, clearcoat: 0.1 }); },
  get spirale() { return teinte('gaineSpirale', 0x26282a, 'plastic', { roughness: 0.68, clearcoat: 0 }); },
  get boyauMat() { return teinte('boyau-mat-6200', 0x3a3b3c, 'rubber', { roughness: 0.82, clearcoat: 0 }); },
  // Tige de forage : acier brun mouillé d'huile (photo 1), rayé en long par la patine. Conduite d'air : tuyau d'acier gris de poussière (photo 10).
  get tige() { return teinte('tige-6200', 0x7a5c44, 'machined', { metalness: 0.85, roughness: 0.34, clearcoat: 0 }); },
  get conduite() { return teinte('conduite-6200', 0x8f908c, 'cast', { metalness: 0.35, roughness: 0.62, clearcoat: 0 }); },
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
  // Couleurs du dessin : bâti, tables et tête rouges, rails gris clair (F01, F03, F14, F15). Le bâti de l'unité 2819 est rouge
  // aussi, sous la rouille. L'ancien modèle était gris-noir d'après des photos qui ne sont plus au dossier.
  const g = api.sub('F14', { monte: MAT.monte });
  g.traverse((q) => { if (q.userData.assemblyId === 'F15') fermer(q); });
  const b = fondre(berceau()); b.position.set(-MAT.x, MAT.monte - MAT.y, 0); g.add(b);
  g.position.set(MAT.x, MAT.y - MAT.monte, 0);
  return chromer(g);
}
/** Berceau : tôle de 1 po boulonnée aux platines des quatre patins de la glissière, bride ronde de la table du mât, voiles. */
export function berceau() {
  const x1 = MAT.x - 0.2692, x0 = x1 - 0.0254, yc = MAT.y - MAT.monte + 1.636, m = 'red';
  const g = G(tx(conge([[-0.395, 0.655, 0.02], [0.395, 0.655, 0.02], [0.395, 1.06, 0.05], [0.235, 1.36, 0.06], [0.12, 1.425, 0.05], [-0.12, 1.425, 0.05], [-0.235, 1.36, 0.06], [-0.395, 1.06, 0.05]]), 0.0254, m, { x: (x0 + x1) / 2, bevel: 0.0015 }),
    T(S.shell(0.192, 0.07, 0.016, m, { axis: 'x', seg: 56 }), [x0 - 0.008, yc, -0.008]), T(cordonRond(0.193, 0.007, m, { axis: 'x' }), [x0 - 0.001, yc, -0.008]),
    vis(arc(0, 0, 0.157, 15, 345, 11).map(([a, b]) => [x0 - 0.016, yc + a, -0.008 + b]), 0.0143, { axis: '-x' }));
  for (const s of [1, -1]) g.add(tz(conge([[x0, 1.06], [x0 - 0.1, 1.06, 0.015], [x0 - 0.1, 1.09, 0.03], [x0, 1.3]]), 0.0127, m, { z: s * 0.235 }), soud([[x0 - 0.002, 1.065, s * 0.243], [x0 - 0.002, 1.285, s * 0.243]], 0.007, m));
  return g;
}
/** Tige de forage : emmanchée dans le raccord d'usure de la tête, descend par les tables jusqu'au sol. */
export function tige() {
  const y1 = MAT.y + 1.392, R = 0.0445;
  return fondre(tourne([[0, 0.0], [R - 0.004, 0.0], [R, 0.004], [R, 0.16], [0.0405, 0.166], [0.0405, y1 - 0.13], [R, y1 - 0.124], [R, y1 - 0.035], [0.0405, y1 - 0.031]], C.tige, 'y', [AXE_TIGE, 0, 0], 48),
    tourne([[0.0405, y1 - 0.032], [0.043, y1 - 0.03], [0.043, y1 + 0.012], [0, y1 + 0.014]], 'steel', 'y', [AXE_TIGE, 0, 0], 40),
    ...[0, PI].map((a) => T(S.box(0.012, 0.055, 0.045, 'steel', { r: 0.002 }), [AXE_TIGE + Math.cos(a) * 0.0385, y1 - 0.08, 0])));
}

// ------------------------------------------------------------------ moteur 37 kW et pompes
/** 5200 : 115 HP ; 6200 : 37 kW (50 HP, bâti 326T, fiche) : 0,8 de la taille, pattes de 12 × 12 1/2 po sur les bossages 6. */
const EM = 0.8, CM = [PLAQUE.x - 0.4835, PLAQUE.y + HAUT.moteur, -0.2005];
export const POSE_MOTEUR = new THREE.Matrix4().makeTranslation(...CM).multiply(new THREE.Matrix4().makeScale(EM, EM, EM)).multiply(new THREE.Matrix4().makeTranslation(-0.112, -0.8605, 0.2));
/** Retire d'un maillage les triangles dont tout est en deçà de z (repère de la racine). */
function couperAvant(o, racine, z) {
  racine.updateMatrixWorld(true);
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = g.attributes.position, M4 = racine.matrixWorld.clone().invert().multiply(o.matrixWorld), v = new THREE.Vector3(), garde = [];
  for (let i = 0; i < a.count; i += 3) { let n = 0; for (let k = 0; k < 3; k++) if (v.fromBufferAttribute(a, i + k).applyMatrix4(M4).z < z) n++; if (n < 3) garde.push(i, i + 1, i + 2); }
  if (garde.length === a.count) return;
  const r = new THREE.BufferGeometry(); r.userData = { ...g.userData };
  for (const [nom, q] of Object.entries(g.attributes)) { const t = new q.array.constructor(garde.length * q.itemSize); garde.forEach((i, j) => { for (let c = 0; c < q.itemSize; c++) t[j * q.itemSize + c] = q.array[i * q.itemSize + c]; }); r.setAttribute(nom, new THREE.BufferAttribute(t, q.itemSize, q.normalized)); }
  o.geometry = r; if (!garde.length) o.visible = false;
}
function capotFentes() {
  const f = []; for (let k = -7; k <= 7; k++) { const y = k * 0.0205, L = Math.sqrt(Math.max(0.156 ** 2 - y * y, 0)), i = Math.max(0.014, Math.sqrt(Math.max(0.045 ** 2 - y * y, 0)) + 0.008); for (const s of [1, -1]) if (L - i > 0.02) f.push(rr(L - i, 0.0105, 0.005, 3, s * (L + i) / 2, y)); }
  return fondre(G(tz(arc(0, 0, 0.172, 0, 354, 60), 0.006, 'blue', { z: -0.009, trous: f }), T(S.cyl(0.171, 0.01, 'rubber', { axis: 'z', seg: 44 }), [0, 0, 0]), T(S.cyl(0.006, 0.003, 'zinc', { axis: 'z', seg: 12 }), [0, 0, -0.0135])));
}
export function moteur6200(api) {
  const g = api.sub('F10');
  for (const r of [1, 2, 3, 4]) for (const c of chercher(g, r)) g.remove(c);   // pas de compresseur : pas de poulie
  g.userData.parts = g.userData.parts.filter((c) => c.parent === g);
  // Bleu : couleur du manuel (F01, F03, F09, F10) ; la photo 10 de l'unité 2819 montre ce bleu là où la poussière est frottée.
  // Pas de surcompresseur : le bout d'arbre du côté ventilateur n'existe pas ; capot à fentes couchées et pastille pleine (photo 10).
  g.traverse((o) => { if (o.isMesh && /steel|rubber/i.test(o.material.name)) couperAvant(o, g, -0.672); });
  g.add(T(capotFentes(), [0.112, 1.11, -0.6845]));
  // plaque signalétique rivée sur le couvercle de la boîte à bornes (place supposée)
  g.add(T(G(S.box(0.15, 0.003, 0.098, 'castAlu', { r: 0.001 }), T(plaqueMoteur(0.142), [0, 0.0019, 0], [-PI / 2, 0, 0]), ...[1, -1].flatMap((a) => [1, -1].map((c) => T(S.cyl(0.003, 0.003, 'zinc', { seg: 10 }), [a * 0.07, 0.002, c * 0.044])))), [0.5165, 1.102, -0.17], [PI / 2, 0, -PI / 2]));
  POSE_MOTEUR.decompose(g.position, g.quaternion, g.scale);
  return g;
}
/** Plaque signalétique : valeurs de la fiche et de la console seulement (37 kW, bâti 326T, 600 V, 60 Hz) ; aucune marque. */
const plaqueMoteur = (w) => imprime('plaque-moteur-6200', w, w * 0.62, (g, W, H) => {
  g.strokeStyle = '#2a2d30'; g.lineWidth = H * 0.012; g.strokeRect(H * 0.04, H * 0.04, W - H * 0.08, H * 0.92); g.fillStyle = '#23262a'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = `900 ${H * 0.17}px Arial, sans-serif`; g.font = `800 ${H * 0.1}px Arial, sans-serif`; g.fillText('3-PHASE INDUCTION MOTOR', W * 0.06, H * 0.17);
  [['kW', '37'], ['V', '600'], ['Hz', '60'], ['PH', '3'], ['FRAME', '326T'], ['HP', '50']].forEach(([a, b], i) => { const x = W * (0.06 + (i % 3) * 0.31), y = H * (0.42 + Math.floor(i / 3) * 0.26); g.strokeRect(x - W * 0.012, y - H * 0.11, W * 0.29, H * 0.22); g.font = `600 ${H * 0.07}px Arial, sans-serif`; g.fillText(a, x, y - H * 0.055); g.font = `700 ${H * 0.11}px Arial, sans-serif`; g.fillText(b, x + W * 0.09, y + H * 0.03); });
}, { fond: '#c3c7c8' });
export const prisePompe = (cle) => prisePosee(prise(PORTS[cle].p, PORTS[cle].d), POSE_MOTEUR);

// ------------------------------------------------------------------ bancs de distribution, coffrets, électrovalves
const BASE = 0.9265;                                              // dessous du support au repère de la 5200
const cale = (p, a, mir) => new THREE.Matrix4().makeTranslation(p[0], PLAQUE.y + HAUT.banc - BASE, p[1]).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeScale(mir ? -1 : 1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-0.03, 0, 0.105));
/** Poses : 0 mise en place (à gauche, en miroir : orifices vers le mât), 1 forage (à droite) ; quatre bossages 2 chacune. */
export const POSE = [cale([PLAQUE.x + 0.361, -0.454], rad(153.4), true), cale([PLAQUE.x + 0.305, 0.511], rad(21.6), false)];
const INV = [0, 1].map((k) => m4([BANC[k][0], 0, BANC[k][1]], [0, LACET, 0]).invert());
const MIR = new THREE.Matrix4().makeTranslation(COFFRET[0], 0, 0).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-COFFRET[0], 0, 0));
/** Orifice d'un banc, au dos comme sur la 5200 : tranche i (0 en bas), voie a ou b ; ou 'P', 'T' au pied, 'P2' en tête. */
export const priseBanc = (k, i, voie) => prisePosee(prise(typeof i === 'string' ? orifice(i) : orifice(voie.toUpperCase(), i), [0, 0, -1]), POSE[k]);
/** Direction du repère d'un banc dans la machine. */
export const dirBanc = (k, d) => V(d).transformDirection(POSE[k]).toArray();
/** Prise du câble de console sous le coffret de mise en place. */
export const PRISE_COFFRET = () => prisePosee(prise([COFFRET[0] + 0.02, COFFRET[1] - 0.175, COFFRET[2] + 0.055], [0, -1, 0]), POSE[0]);
/** Organes de F09 de la 5200, pris un par un et reposés. */
export function bancs() {
  const pris = new Map(), VEUT = { 19: 0, 10: 0, 18: 0, 20: 0, 14: 1, 16: 1, 9: 1, 11: 1, 12: 1, 13: 1 };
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
  return out;
}

// ------------------------------------------------------------------ organes de F11 et F12 portés par le réservoir
/** Distributeur de translation 16, posé sur les plats soudés du couvercle arrière, sous le chevalet. */
export const DEC_TRANS = [2.004, -0.0493, 0];
/** Pompe à eau 35 (F12) : ses pattes et l'équerre de son moteur tombent sur les huit trous de la console 10061628. */
export const DEC_EAU = [2.1085, -0.0637, 0.002];
/** Filtre de retour 29 et 30 sous la tablette à six lumières (rep. 5 du réservoir), devant la bague de retour 1 1/4 po. */
export const FILTRE = [0.3275, 1.371, 0.571];
/** Collecteur de retour 32, vissé à l'entrée du filtre : six orifices par-dessous. */
export const COLLECTEUR = [0.405, 1.371, 0.571];
let pris11 = null;
function deF11() {
  if (pris11) return pris11;
  pris11 = new Map();
  F11({ part(ref, o) { if ([1, 3, 5, 6, 7, 8, 16, 20].includes(ref)) { if (!pris11.has(ref)) pris11.set(ref, []); pris11.get(ref).push(o); } return o; }, sub: () => new THREE.Group() });
  return pris11;
}
const F11de = (ref, i, d) => fondre(T(G(deF11().get(ref)[i].clone()), d));
/** Ligne d'air de la 5200 (F11 rep. 1, 3, 5, 6, 7, 8) : ses deux colliers 2 sont à 490 mm, ceux de la 6200 à 495 mm. */
export const DEC_LIGNE = [2.0725, -0.0555, 0.0025];
export const ligneAir = () => [[1, 0], [3, 0], [5, 0], [6, 0], [7, 0], [8, 0], [8, 1]].map(([r, i]) => [r, F11de(r, i, DEC_LIGNE)]);
/** Tube de sortie du filtre à air (partie du rep. 2 de la 5200), tenu par le collier avant ; il finit par une bague taraudée. */
export function sortieAir() { const [a, b, c] = DEC_LIGNE, p = ([x, y, z]) => [x + a, y + b, z + c]; return G(tuyau([[-1.905, 1.49, -0.7], [-1.7, 1.49, -0.7], [-1.672, 1.42, -0.69]].map(p), 0.0255, 'black', { rc: 0.075, radial: 18 })); }
export const priseSortieAir = () => prise([0.4005 + 0.0015, 1.3645 - 0.004, -0.6875 + 0.0005], [0.368, -0.921, 0.131]);
/** Pompe d'huile de foration 20, debout sur le réservoir 26 (ici le rep. 7 du dessin F10), dans son trou de droite. */
export const pompeHuile = () => fondre(G(F11de(20, 0, [2.048, -0.0535, -0.049]), T(S.box(0.09, 0.008, 0.09, 'black', { r: 0.003 }), [0.036, 1.4645, 0.588])));
export const distributeurTranslation = () => fondre(T(G(deF11().get(16)[0].clone()), DEC_TRANS));
export function pompeEau(api) { const g = api.sub('F12'); g.position.set(...DEC_EAU); return g; }
/** Tête du filtre : lamages d'entrée et de sortie dans l'axe X, oreilles boulonnées sous la tablette. */
export function filtreRetour() {
  const [x, y, z] = FILTRE;
  return [fondre(T(G(tourne([[0, -0.03], [0.046, -0.03], [0.048, -0.026], [0.048, -0.008], [0.036, 0.004], [0.034, 0.022], [0, 0.024]], 'castAlu', 'y', undefined, 36), T(S.cyl(0.0225, 0.104, 'castAlu', { axis: 'x', seg: 24 }), [0, 0, 0]),
    ...[1, -1].map((s) => T(S.nut(0.05, 0.018, 'castAlu', { axis: 'x' }), [s * 0.048, 0, 0])), T(S.box(0.07, 0.012, 0.09, 'castAlu', { r: 0.003 }), [0, 0.0215, 0]), vis([[-0.026, 0.0342, -0.029], [0.026, 0.0342, -0.029], [-0.026, 0.0342, 0.029], [0.026, 0.0342, 0.029]], 0.0079),
    // coude de sortie, vissé dans la bague du flanc
    T(tuyau([[-0.05, 0, 0], [-0.1015, 0, 0], [-0.1015, 0, -0.055]], 0.0165, 'zinc', { rc: 0.03, radial: 18 }), [0, 0, 0]), T(S.nut(0.042, 0.016, 'zinc', { axis: 'x' }), [-0.066, 0, 0]), T(S.nut(0.042, 0.016, 'zinc', { axis: 'z' }), [-0.1015, 0, -0.044])), [x, y, z])),
  fondre(T(G(tourne([[0, -0.178], [0.02, -0.178], [0.036, -0.17], [0.0445, -0.152], [0.045, -0.145], [0.045, -0.036], [0.043, -0.0305], [0, -0.0305]], 'white', 'y', undefined, 40), T(S.ring(0.0458, 0.04, 0.01, 'white'), [0, -0.037, 0])), [x, y, z]))];
}
export function collecteurRetour() {
  const [x, y, z] = COLLECTEUR;
  return fondre(T(G(bloc(0, 0.325, -0.03, 0.03, -0.03, 0.03, 'blackCast', 0.004), T(S.nut(0.042, 0.024, 'zinc', { axis: 'x' }), [-0.012, 0, 0]), T(S.nut(0.03, 0.012, 'zinc', { axis: 'x' }), [0.33, 0, 0]), vis([[0.06, 0.03, 0], [0.265, 0.03, 0]], 0.0095)), [x, y, z]));
}
/** Orifices sous le collecteur, k = 0 (près du filtre) à 5. */
export const priseCollecteur = (k) => prise([COLLECTEUR[0] + 0.04 + k * 0.049, COLLECTEUR[1] - 0.03, COLLECTEUR[2]], [0, -1, 0]);
/**
 * Conduite d'air rigide de 2 po le long du bord gauche de la plaque (photos 10 et 11 d'une 6200), sur les six appuis de collier Stauff
 * 2843019 du dessin F07 (rep. 8) : trois colliers en deux moitiés, plaque et deux vis, manchons vissés aux bouts.
 */
export const CONDUITE = { x0: 0.742, x1: 2.318, y: PLAQUE.y + 0.0746, z: -0.75, r: 0.0302, colliers: [0.855, 1.502, 2.184] };
export function conduiteAir() {
  const { x0, x1, y, z, r, colliers } = CONDUITE, m = C.conduite, g = G();
  g.add(T(S.cyl(r, x1 - x0, m, { axis: 'x', seg: 36 }), [(x0 + x1) / 2, y, z]));
  // manchon court à chaque bout, puis réduction à six pans où se visse le boyau
  for (const [x, s] of [[x0, -1], [x1, 1]]) g.add(tourne([[r - 0.001, -0.075], [0.0385, -0.075], [0.0405, -0.071], [0.0405, -0.004], [0.0385, 0], [0, 0]].map(([a, b]) => [a, b * s]), m, 'x', [x, y, z], 32), T(S.nut(0.07, 0.024, 'zinc', { axis: 'x' }), [x + s * 0.012, y, z]), T(S.cyl(0.026, 0.012, 'zinc', { axis: 'x', seg: 24 }), [x + s * 0.03, y, z]));
  // manchon d'assemblage des deux longueurs de tuyau
  g.add(tourne([[r - 0.001, -0.041], [0.039, -0.041], [0.041, -0.037], [0.041, 0.037], [0.039, 0.041], [r - 0.001, 0.041]], m, 'x', [1.72, y, z], 32));
  for (const x of colliers) {
    const h = 0.0505;
    for (const s of [1, -1]) { const p = [[-0.0575, s * 0.001], [-0.0575, s * h], [0.0575, s * h], [0.0575, s * 0.001], ...arc(0, 0, r, 0, s * 180, 16).map(([a, b]) => [a, b + s * 0.001])]; g.add(T(tx(s > 0 ? p : [...p].reverse(), 0.044, m, { bevel: 0.0015 }), [x, y, z])); }
    g.add(T(S.box(0.046, 0.007, 0.115, m, { r: 0.0015 }), [x, y + h + 0.0036, z]), T(S.box(0.046, 0.006, 0.122, m, { r: 0.001 }), [x, y - h - 0.0008, z]), vis([[x, y + h + 0.007, z - 0.044], [x, y + h + 0.007, z + 0.044]], 0.0111));
  }
  return fondre(g);
}
export const priseConduite = (k) => prise([k ? CONDUITE.x1 + 0.036 : CONDUITE.x0 - 0.036, CONDUITE.y, CONDUITE.z], [k ? 1 : -1, 0, 0]);
/** Moteur hydraulique de la pompe à eau : deux orifices en façade. */
export const priseEau = (j) => prise([-1.6 + DEC_EAU[0], 1.49 + (j ? -0.017 : 0.017) + DEC_EAU[1], 0.077 + (j ? -0.008 : 0.008) + DEC_EAU[2]], [1, 0, 0]);
/** Distributeur de translation : tranche k (0, 1), voie j sur le dessus ; pression au bout, retour sur la tranche d'entrée. */
export const priseTrans = (k, j) => prise([(j ? -2.235 : -2.29) + DEC_TRANS[0], (j ? 1.701 : 1.7285) + DEC_TRANS[1], [-0.29, -0.24][k]], [0, 1, 0]);
export const priseTransP = () => prise([-2.26 + DEC_TRANS[0], 1.636 + DEC_TRANS[1], -0.129], [0, 0, 1]);
export const priseTransT = () => prise([-2.235 + DEC_TRANS[0], 1.701 + DEC_TRANS[1], -0.19], [0, 1, 0]);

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
export { S, THREE, M, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, vis, tourne, soud, versAxe, m4, tuyau, mat };
