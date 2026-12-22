// Outils de modélisation communs aux assemblages de la LP12 (tôles, vérins entre deux points, roues, bandes
// réfléchissantes, treillis, matériaux relevés sur les photos de la MRI 4845).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { slab, rrect, rect } from '../dr1500-u/parts/_groupes.js';

export { slab, bent, perforee, ventilateur, faisceau, rrect, arc, rect } from '../dr1500-u/parts/_groupes.js';
export { decal } from './decals.js';

// Matériaux propres à la machine (photos) : gris foncé des planchers, garde-boue et béquilles ; inox brossé du
// panneau UNI-DRILL et des porte-cales ; toile isolante de l'échappement ; fonte d'alu de la pompe triplex ;
// zingage jaune (bichromaté) du réservoir de lubrification ; bleu du moteur électrique.
const PEINT = { metalness: 0, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3 };
export const M = {
  gris: withFinish(new THREE.MeshPhysicalMaterial({ ...PEINT, color: 0x46484c }), 'paintSatin'),
  grisVerin: withFinish(new THREE.MeshPhysicalMaterial({ ...PEINT, color: 0x55575a, roughness: 0.42 }), 'paintSatin'),
  inox: withFinish(new THREE.MeshStandardMaterial({ color: 0xc4c6c7, metalness: 0.82, roughness: 0.4 }), 'machined'),
  toile: withFinish(new THREE.MeshStandardMaterial({ color: 0xb9b6ae, metalness: 0.25, roughness: 0.75 }), 'rubber'),
  alu: withFinish(new THREE.MeshStandardMaterial({ color: 0xc2c3c1, metalness: 0.7, roughness: 0.55 }), 'cast'),
  noirMat: withFinish(new THREE.MeshStandardMaterial({ color: 0x1d1e20, metalness: 0.15, roughness: 0.7 }), 'paintDark'),
  zincJaune: withFinish(new THREE.MeshStandardMaterial({ color: 0xb59a45, metalness: 0.75, roughness: 0.42 }), 'machined'),
  bleuMoteur: withFinish(new THREE.MeshPhysicalMaterial({ ...PEINT, color: 0x1f4f9a }), 'paintSatin'),
  cuivre: withFinish(new THREE.MeshStandardMaterial({ color: 0x6e4a34, metalness: 0.6, roughness: 0.6 }), 'machined'),
  vertMarche: withFinish(new THREE.MeshPhysicalMaterial({ ...PEINT, color: 0x1f7a52 }), 'paintSatin'),
  bandeBlanche: new THREE.MeshStandardMaterial({ color: 0xf4f4f0, emissive: 0x55554f, emissiveIntensity: 0.5, roughness: 0.45 }),
  bandeRouge: new THREE.MeshStandardMaterial({ color: 0xd8141c, emissive: 0x5a0408, emissiveIntensity: 0.6, roughness: 0.45 }),
};
Object.entries(M).forEach(([k, m]) => { m.name = `lp12-${k}`; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; });
for (const k of ['bandeBlanche', 'bandeRouge']) { M[k].polygonOffsetFactor = -1; M[k].polygonOffsetUnits = -1; }

/** Vérin hydraulique de l'œil A à l'œil B (points 3D), alésage bore. */
export function verinAB(api, A, B, bore, { rodR, ext = 0.45, mat = 'red' } = {}) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B);
  const len = a.distanceTo(b);
  const c = api.S.hydCylinder(len, bore, { material: mat, rodR, ext });
  const g = new THREE.Group();
  g.add(c);
  g.position.copy(a);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize());
  return g;
}

/** Tôle de contour [[x, y]...] (plan XY) épaisseur t centrée en z, avec trous ronds [x, y, r] ou contours. */
export function tole(api, pts, t, mat = 'red', holes = []) {
  return slab(api, pts, holes, t, mat);
}
/** Tôle horizontale : contour donné en [x, z], épaisseur t centrée sur la hauteur y. */
export const toleXZ = (api, pts, t, y, mat = 'red', holes = []) => api.S.at(slab(api, pts, holes, t, mat), [0, y, 0], [Math.PI / 2, 0, 0]);
/** Tôle transversale : contour donné en [z, y], épaisseur t centrée sur l'abscisse x. */
export const toleZY = (api, pts, t, x, mat = 'red', holes = []) => api.S.at(slab(api, pts, holes, t, mat), [x, 0, 0], [0, -Math.PI / 2, 0]);

/** Pose un objet : position et rotation [rx, ry, rz]. */
export const pose = (api, o, p, r) => api.S.at(o, p, r);

/**
 * Bande réfléchissante rouge et blanche (ruban de visibilité) : longueur L selon x, hauteur h, face vers +Z.
 * motif : suite de couleurs ('r' rouge, 'b' blanc) répartie sur la longueur.
 */
export function bande(api, L, h = 0.05, motif = 'brb') {
  const { S } = api;
  const n = motif.length, g = S.group();
  [...motif].forEach((c, i) => {
    g.add(S.at(S.box(L / n, h, 0.0012, c === 'r' ? M.bandeRouge : M.bandeBlanche), [-L / 2 + (L / n) * (i + 0.5), 0, 0]));
  });
  return g;
}

/**
 * Treillis soudé (cabine) : cadre w × h dans le plan XY (coin bas-gauche à l'origine), maille carrée pas,
 * fil d.
 */
export function treillis(api, w, h, { pas = 0.05, d = 0.006, mat = 'red' } = {}) {
  const { S } = api;
  const fils = [];
  const nx = Math.max(1, Math.round(w / pas)), ny = Math.max(1, Math.round(h / pas));
  for (let i = 1; i < nx; i++) {
    const x = (w * i) / nx;
    fils.push(S.at(S.box(d, h, d, mat), [x, h / 2, 0]));
  }
  for (let j = 1; j < ny; j++) fils.push(S.at(S.box(w, d, d, mat), [w / 2, (h * j) / ny, d * 0.6]));
  return S.merged(fils, mat);
}

/** Tôle percée d'une fenêtre à coins arrondis (plan XY) : w × h, fenêtre [x0, y0, x1, y1], rayon r. */
export function cadreFenetre(api, w, h, f, r, t, mat = 'red') {
  return slab(api, rect(w / 2, h / 2, w, h), [rrect(f[0], f[1], f[2], f[3], r)], t, mat);
}

/**
 * Roue 12.00-20 des photos : pneu industriel à pavés (Solideal / Magnum), jante à disque noire, moyeu et
 * écrous. Axe selon z, centre à l'origine ; cote = +1 si la face extérieure regarde +z.
 */
export function roue(api, { cote = 1 } = {}) {
  const { S } = api;
  const R = 0.56, W = 0.31, rj = 0.265;
  const prof = [[rj, -W * 0.44], [R - 0.07, -W / 2], [R - 0.018, -W / 2 + 0.004], [R, -W * 0.4], [R, W * 0.4], [R - 0.018, W / 2 - 0.004], [R - 0.07, W / 2], [rj, W * 0.44]];
  const pneu = S.lathe(prof, 'pneu', { axis: 'z', seg: 56 });
  // Sculpture : deux rangées de pavés décalés et pavés d'épaule débordant sur le flanc.
  const paves = [];
  const n = 28;
  for (let k = 0; k < n; k++) {
    for (const s of [-1, 1]) {
      const a = ((k + (s > 0 ? 0.5 : 0)) / n) * Math.PI * 2;
      paves.push(S.at(S.box(0.088, 0.02, W * 0.43, 'pneu', { r: 0.004 }), [Math.cos(a) * (R - 0.005), Math.sin(a) * (R - 0.005), s * W * 0.235], [0, 0, a + Math.PI / 2 + s * 0.12]));
      paves.push(S.at(S.box(0.088, 0.07, 0.018, 'pneu', { r: 0.004 }), [Math.cos(a) * (R - 0.04), Math.sin(a) * (R - 0.04), s * (W / 2 + 0.001)], [0, 0, a + Math.PI / 2]));
    }
  }
  const g = S.group(pneu, S.merged(paves, 'pneu'));
  // Jante noire : cerceau, disque en retrait, moyeu saillant et dix écrous.
  const zd = cote * W * 0.2;
  g.add(S.ring(rj + 0.006, rj - 0.012, W * 0.9, 'black', { axis: 'z', seg: 48 }));
  g.add(S.at(S.lathe([[0.11, -0.006], [rj - 0.012, -0.006], [rj - 0.012, 0.006], [0.2, 0.02], [0.11, 0.02]], 'black', { axis: 'z', seg: 48 }), [0, 0, zd], cote < 0 ? [Math.PI, 0, 0] : null));
  g.add(S.at(S.cyl(0.115, 0.07, 'black', { axis: 'z', seg: 32 }), [0, 0, zd + cote * 0.04]));
  g.add(S.at(S.cyl(0.07, 0.02, 'blackCast', { axis: 'z', seg: 24 }), [0, 0, zd + cote * 0.085]));
  g.add(S.at(S.boltCircle(10, 0.168, 0.024, 0.03, 'blackOxide', { axis: 'z', washer: false }), [0, 0, zd + cote * 0.024], cote < 0 ? [Math.PI, 0, 0] : null));
  g.add(S.at(S.boltCircle(8, 0.09, 0.014, 0.016, 'blackOxide', { axis: 'z', washer: false }), [0, 0, zd + cote * 0.076], cote < 0 ? [Math.PI, 0, 0] : null));
  return g;
}

/** Gaine spiralée noire autour d'un faisceau de boyaux : tube épais annelé le long des points. */
export function gaine(api, pts, r) {
  const { S } = api;
  // Tube de plastique sans embouts (les boyaux qu'elle porte sont dessinés à part), sur la même courbe que les spires.
  const boyau = S.hose(pts, r, { material: 'plastic' });
  boyau.children.filter((c) => c.userData.isTubeEnds).forEach((c) => boyau.remove(c));
  boyau.userData.trace = { pts, r, fourreau: true };
  const g = S.group(boyau);
  const courbe = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const n = Math.max(6, Math.round(courbe.getLength() / (r * 0.9)));
  const anneaux = [];
  for (let i = 1; i < n; i++) {
    const p = courbe.getPointAt(i / n), t = courbe.getTangentAt(i / n);
    const a = S.torus(r * 1.02, r * 0.16, 'plastic', { axis: 'y' });
    a.position.copy(p);
    a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t);
    anneaux.push(a);
  }
  g.add(S.merged(anneaux, 'plastic'));
  return g;
}

/**
 * Sous-assemblage inséré s'il est déjà modélisé, sinon la forme de secours (fonction qui renvoie un objet) :
 * pour une ligne qui renvoie à un ensemble pas encore fait.
 */
export function sousOu(api, id, secours) {
  try {
    return api.sub(id);
  } catch (e) {
    if (!/introuvable/.test(e.message)) throw e;
    return secours();
  }
}

/**
 * Retire d'un sous-assemblage inséré ses pièces de situation (lignes « REF » : cadre, moteur… redessinés pour situer le
 * montage sur sa propre page) quand le parent porte déjà la vraie pièce au même endroit.
 */
export function sansRefs(asm, refs) {
  const parts = asm.userData.parts;
  if (!parts) return asm;
  for (const p of parts.filter((q) => refs.includes(q.userData.partRef))) {
    p.parent?.remove(p);
    parts.splice(parts.indexOf(p), 1);
  }
  return asm;
}

/** Retire d'un sous-assemblage inséré ses objets hors liste (ajoutés par api.add : silhouette de situation, etc.). */
export function sansAjouts(asm) {
  const parts = asm.userData.parts;
  if (parts) for (const c of [...asm.children]) if (!parts.includes(c)) asm.remove(c);
  return asm;
}

/** Sous-assemblage d'identifiant donné, inséré quelque part sous un objet (null s'il n'y est pas). */
export function sousAsm(obj, id) {
  let trouve = null;
  obj?.traverse((o) => { if (!trouve && o.userData.assemblyId === id) trouve = o; });
  return trouve;
}
