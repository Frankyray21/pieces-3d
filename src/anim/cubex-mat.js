// Mât mobile de la Cubex MRI 5200 pour l'animation « Dévisser une tige » (site et export Unreal) : mât F14, tables (F15),
// tête de rotation (F18) sur son chariot (F16), et le train de tiges de 3 1/2 po (train-forage-ith).
// Ordre du travail retenu par François (2026-11-29, 2026-12-04) : la machine CASSE d'abord le joint du saver sub, ce qui
// permet à l'aide-foreur de finir à la main, sans clé à tige (même ordre que le jeu Chantier Cubex ITH, js/cycle.js) :
//   1. fin du forage, le joint du saver sub est juste au-dessus des tables : elles prennent les méplats de la tige du haut ;
//   2. coup de rotation à gauche : le joint du saver sub se décolle, moins d'un tour ;
//   3. tables ouvertes, 4. l'avance remonte le train d'une tige, 5. tables refermées sur les méplats de la tige du bas ;
//   6. rotation inverse : la tête et la tige du haut tournent, l'avance suit le pas du filet ;
//   7. le joint libéré, la tête soulève la tige du haut.
// Suite, non animée : foreuse au neutre, l'aide finit de dévisser la tige du saver sub à la main et la porte au rack.
// Pièces et mouvements : manuel de la Cubex (tables à charnières et vérins F15, chariot et vérin d'avance
// F14 / F16, saver sub F18), PRO-OP-ITH-004 et vidéos de chantier (tables qui s'ouvrent en deux, V1). Durées raccourcies.
//
// Repère du mât (F14) : X le long du mât (0 au pied, vers la tête), axe des tiges en y = MAST.rodY, z = 0.
import * as THREE from 'three';
import * as S from '../viewer/shapes.js';
import { MAST } from '../models/cubex-mri-5200/mast.js';
import { pieces } from '../models/train-forage-ith/index.js';
import { TIGE } from '../models/train-forage-ith/forme.js';

const OPEN = 0.7; // ouverture des tables sur leurs charnières (rad), comme dans le modèle F15
const L_TIGE = TIGE.longueurs[5] / 1000; // tiges de 5 pi (m)
const SAVER_BAS = 0.304; // bout du saver sub sous l'axe de la tête (F18, m)
// Filet des tiges de 3 1/2 po : 2 3/8 API REG, 5 filets au pouce, conique. TOURS règle l'animation, pas le texte : la 3D
// des tiges est dessinée avec une conicité de 1/6 et se dégage en 7 tours (recul de 37 mm, filets de 3,1 mm). La fiche du
// train de forage donne 1/4 : le même calcul fait alors environ 5 tours. Le texte de l'étape ne dit donc pas de nombre.
const PAS = 25.4 / 5 / 1000;
const TOURS = 7;
const CASSE = 0.4; // coup de rotation qui casse le joint du saver sub (tours)
// Joint : épaulement de la tige tenue, 7 cm au-dessus des tables (le chariot passe tout juste au-dessus d'elles), ses
// méplats dans les slip plates (ajusterMat).
const X_JOINT = 0.1;
const DEGAGE = 0.2; // levée de la tige du haut après le dévissage (m)

/** Étapes de l'animation : début (s), durée (s), titre et texte. */
export const ETAPES = [
  { d: 3.5, titre: 'Fermer les tables', texte: 'Fin du forage, rotation arrêtée : le joint du saver sub est juste au-dessus des tables. Les slip plates prennent les méplats de la tige du haut.' },
  { d: 2.5, titre: 'Casser le joint du saver sub', texte: 'Coup de rotation à gauche, moins d\'un tour : les tables retiennent la tige, le joint se décolle. La tige reste vissée, mais l\'aide-foreur pourra finir à la main.' },
  { d: 3, titre: 'Ouvrir les tables', texte: 'Les vérins ouvrent les deux moitiés : le train pend de nouveau à la tête.' },
  { d: 6, titre: 'Remonter le train', texte: 'L\'avance remonte le train d\'une longueur de tige (5 pi) : le joint entre les deux tiges arrive juste au-dessus des tables.' },
  { d: 3.5, titre: 'Refermer les tables', texte: 'Les slip plates prennent les méplats de la tige du bas.' },
  { d: 7, titre: 'Dévisser le joint', texte: 'La tête tourne à gauche, lentement : la tige du haut se dévisse de la tige du bas, retenue par les tables. L\'avance suit le pas du filet, conique, jusqu\'à ce qu\'il soit libre.' },
  { d: 3, titre: 'Dégager le joint', texte: 'Le filet est libre : la tête soulève la tige du haut. La tige du bas reste prise dans les tables.' },
  { d: 3, titre: 'Finir à la main', texte: 'Suite du travail (non animée) : foreuse au neutre, l\'aide-foreur finit de dévisser la tige du saver sub à la main, sans clé à tige, et la porte au rack à tiges.' },
].reduce((l, e) => [...l, { t: l.length ? l.at(-1).t + l.at(-1).d : 0, ...e }], []);
export const DUREE = ETAPES.at(-1).t + ETAPES.at(-1).d;

const AXE_X = new THREE.Vector3(1, 0, 0);
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const part = (t, i) => (t - ETAPES[i].t) / ETAPES[i].d;
const phase = (t, i) => lisse(part(t, i));

/** État de la machine à l'instant t (s) ; positions le long du mât (m), angles en rotation inverse (rad). */
export function etat(t) {
  const coup = lisse((part(t, 1) - 0.35) / 0.3) * CASSE, monte = phase(t, 3) * L_TIGE;
  const devisse = Math.min(1, Math.max(0, part(t, 5))) * TOURS, ecart = devisse * PAS + phase(t, 6) * DEGAGE;
  return {
    ouverture: 1 - phase(t, 0) + phase(t, 2) - phase(t, 4), // 1 : tables ouvertes, 0 : fermées
    saver: X_JOINT + coup * PAS + monte + ecart, // bout du saver sub (la tête recule du pas du filet)
    haut: X_JOINT - L_TIGE + monte + ecart, // pied de la tige du haut : les tables la retiennent pendant le coup
    bas: X_JOINT - 2 * L_TIGE + monte, // pied de la tige du bas
    angSaver: (coup + devisse) * Math.PI * 2,
    angHaut: devisse * Math.PI * 2,
  };
}

/** Hauteur de la tête (axe) le long du mât à l'instant t (m). */
export const hauteurTete = (t) => etat(t).saver + SAVER_BAS;

export function etapeA(t) {
  let i = 0;
  ETAPES.forEach((e, k) => { if (t >= e.t) i = k; });
  return i;
}

/** Pièces (objets 3D) d'un sous-assemblage, par repère. */
const pieceDe = (noeud, ref) => (noeud?.userData.parts || []).filter((p) => p.userData.partRef === ref);

/**
 * Rend mobile le mât d'un modèle (nœud du sous-assemblage F14, dans le site ou dans la vue générale F04) :
 * ajoute le train de tiges et le fût mobile du vérin d'avance, et rend { poser(t), corps, extra }.
 * corps : objets qui bougent ensemble (tables, vérins de tables, chariot, saver sub, tiges), pour l'export.
 */
export function animerMat(root) {
  const { rodY, carriageX: cx } = MAST;
  // ---------------------------------------------------------------- pièces mobiles

  const f15 = pieceDe(root, '4')[0];
  // Tables, mâchoires, centreurs, vérins de mâchoires et leurs axes : groupes qui pivotent sur la charnière.
  const bascule = (f15?.userData.parts || [])
    .filter((p) => Math.abs(Math.abs(p.rotation.x) - OPEN) < 1e-6 && p.userData.partRef !== '20')
    .map((p) => ({ p, s: Math.sign(p.rotation.x) }));
  // Vérins de tables : de la patte du bloc de pied (A) à l'oreille de la table (B), qui tourne avec elle.
  const verins = pieceDe(f15, '20').map((p) => {
    const s = Math.sign(p.position.z);
    const A = p.position.clone();
    const bout = (a) => new THREE.Vector3(-0.16, 0.26, s * 0.33).sub(new THREE.Vector3(0, 0.13, s * 0.2))
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), s * a).add(new THREE.Vector3(0, 0.13, s * 0.2));
    return { p, s, A, l0: bout(OPEN).sub(A).length(), bout };
  });

  // Chariot : plaque (F16), tête (F18, repère 1), support du joint tournant (2).
  const chariot = ['F16', '1', '2'].flatMap((r) => pieceDe(root, r)).map((p) => ({ p, base: p.position.clone() }));
  const saver = pieceDe(pieceDe(root, '1')[0], '1')[0];
  // Vérin d'avance (3) : fût et tiges fusionnés dans le modèle ; remplacé ici par un fût qui suit le
  // chariot et des tiges fixes (mêmes cotes que F14).
  for (const p of pieceDe(root, '3')) p.visible = false;
  const extra = new THREE.Group();
  extra.name = 'animation';
  root.add(extra);
  extra.add(S.at(S.cyl(0.03, 2.6, 'chrome', { axis: 'x' }), [1.57, 0, 0]));
  for (const x of [0.285, 2.845]) extra.add(S.at(S.cyl(0.04, 0.028, 'steel', { axis: 'x', seg: 6 }), [x, 0, 0]));
  const fut = new THREE.Group();
  fut.add(S.at(S.cyl(0.06, 1.1, 'red', { axis: 'x' }), [0, 0, 0]));
  fut.add(S.at(S.cyl(0.065, 0.06, 'red', { axis: 'x' }), [-0.52, 0, 0]));
  fut.add(S.at(S.cyl(0.065, 0.06, 'red', { axis: 'x' }), [0.52, 0, 0]));
  fut.add(S.at(S.cyl(0.074, 0.07, 'red', { axis: 'x' }), [0, 0, 0]));
  extra.add(fut);

  // Tiges : groupe posé sur l'axe (Y de la tige → X du mât), tige tournée autour de son axe.
  const tige = (couleur) => {
    const g = new THREE.Group();
    g.rotation.z = -Math.PI / 2;
    const t = pieces.tige(5, couleur);
    g.add(t);
    extra.add(g);
    return { g, t };
  };
  const haut = tige('jaune');
  const bas = tige('noire');
  function poser(t) {
    const e = etat(t);
    const a = OPEN * e.ouverture;
    for (const { p, s } of bascule) p.rotation.x = s * a;
    for (const v of verins) {
      const d = v.bout(a).sub(v.A);
      v.p.rotation.x = Math.atan2(d.z, d.y);
      v.p.scale.set(1, d.length() / v.l0, 1);
    }
    bas.g.position.set(e.bas, rodY, 0);
    haut.g.position.set(e.haut, rodY, 0);
    haut.t.rotation.y = e.angHaut;
    const dx = e.saver + SAVER_BAS - cx;
    for (const { p, base } of chariot) p.position.copy(base).addScaledVector(AXE_X, dx);
    fut.position.set(cx + dx, 0, 0);
    if (saver) saver.rotation.x = e.angSaver;
  }

  return {
    poser,
    extra,
    corps: { bascule, verins, chariot, saver, fut, haut: haut.t, bas: bas.g },
  };
}

/**
 * Tables et vérin d'avance mis à la tige de 3 1/2 po (après animerMat) : slip plates en haut des tables, sur les méplats
 * de la tige tenue (dessin F15 et vidéo de chantier V1), centreurs en bas, alésages ramenés à la tige ; tiges du vérin
 * d'avance jusqu'au bloc de pied et glissières jusqu'au-dessus des tables, pour que la tête descende au joint. Mêmes
 * retouches que la page Simulation (src/simulation/cubex-5200.js, ajusterMat). Le modèle du catalogue n'est pas changé.
 */
export function ajusterMat(mat, C, extra) {
  const { rodY } = MAST;
  const BAS = 0.245, HAUT = -0.23, dx = { 1: BAS, 2: BAS, 5: BAS, 6: BAS, 9: BAS, 10: BAS, 3: HAUT, 4: HAUT, 7: HAUT, 8: HAUT, 11: HAUT };
  const alesage = { 1: 0.052, 2: 0.075, 3: 0.05, 4: 0.072 }, v = new THREE.Vector3(), inv = new THREE.Matrix4();
  for (const { p } of C.bascule) {
    const ref = p.userData.partRef;
    if (dx[ref]) { p.position.x += dx[ref]; p.userData.basePos?.copy(p.position); }
    const rs = alesage[ref];
    if (!rs) continue;
    // table refermée (angle nul) : l'axe de la tige est en y = rodY, z = 0 dans le repère du mât
    const a = p.rotation.x, dr = rs - 0.046;
    p.rotation.x = 0;
    p.updateWorldMatrix(true, true);
    const versMat = new THREE.Matrix4().copy(p.parent.matrixWorld).invert();
    p.traverse((o) => {
      if (!o.isMesh) return;
      const M = new THREE.Matrix4().multiplyMatrices(versMat, o.matrixWorld), P = (o.geometry = o.geometry.clone()).attributes.position;
      inv.copy(M).invert();
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M);
        const r = Math.hypot(v.y - rodY, v.z);
        if (r > rs + 0.006 || r < 1e-4) continue;
        v.y = rodY + ((v.y - rodY) * (r - dr)) / r; v.z = (v.z * (r - dr)) / r;
        v.applyMatrix4(inv);
        P.setXYZ(i, v.x, v.y, v.z);
      }
      P.needsUpdate = true;
    });
    p.rotation.x = a;
  }
  for (const o of extra.children.slice(0, 2)) o.visible = false;
  extra.add(S.at(S.cyl(0.03, 3.21, 'chrome', { axis: 'x' }), [1.255, 0, 0]));
  extra.add(S.at(S.cyl(0.04, 0.028, 'steel', { axis: 'x', seg: 6 }), [-0.34, 0, 0]));
  for (const s of [1, -1]) extra.add(S.at(S.box(0.07, 0.05, 0.05, 'steel'), [0.17, 0.115, s * 0.2]));
}
