// Animation « Dévisser une tige » de la foreuse Cubex MRI 5200 : le mât (F14) debout, tables au pied (F15),
// tête de rotation (F18) sur son chariot (F16), et le train de tiges de 3 1/2 po (train-forage-ith).
// La machine joue la séquence de dévissage d'un joint de tiges :
//   1. le train remonte, le joint arrive aux tables (tables ouvertes) ;
//   2. les tables se referment : les slip plates prennent les méplats de la tige du bas ;
//   3. rotation inverse : la tête et la tige du haut tournent, l'avance suit le pas du filet ;
//   4. le joint libéré, la tête soulève la tige du haut.
// Pièces et mouvements : manuel de la Cubex (tables à charnières et vérins F15, chariot et vérin d'avance
// F14 / F16, saver sub F18). Ordre des opérations : PRO-OP-ITH-004 et vidéos de chantier (tables qui
// s'ouvrent en deux, V1). Durées raccourcies pour la lecture ; le reste du travail (dévisser la tige du
// saver sub, la sortir du mât) n'est pas animé.
//
// Repère du mât (F14) : X le long du mât (0 au pied, vers la tête), axe des tiges en y = MAST.rodY, z = 0.
// Le mât est posé debout : X du mât → haut, Y du mât (côté tête) → +Z du monde, Z du mât → +X du monde.
import * as THREE from 'three';
import { Viewer } from '../viewer/Viewer.js';
import { buildProcedural } from '../viewer/assembly.js';
import * as S from '../viewer/shapes.js';
import builders from '../models/cubex-mri-5200/index.js';
import { MAST } from '../models/cubex-mri-5200/mast.js';
import { pieces } from '../models/train-forage-ith/index.js';
import { TIGE } from '../models/train-forage-ith/forme.js';

const OPEN = 0.7; // ouverture des tables sur leurs charnières (rad), comme dans le modèle F15
const L_TIGE = TIGE.longueurs[5] / 1000; // tiges de 5 pi (m)
const SAVER_BAS = 0.304; // bout du saver sub sous l'axe de la tête (F18, m)
// Filet des tiges de 3 1/2 po : 2 3/8 API REG, 5 filets au pouce ; environ 15 tours pour dégager le joint.
const PAS = 25.4 / 5 / 1000;
const TOURS = 15;
// Joint (épaulement de la tige du bas) placé pour que les méplats de la tige du bas soient dans les slip
// plates (x de -0,35 à -0,25 dans F15) ; les centreurs guident la tige du haut.
const X_JOINT = -0.205;
const REMONTEE = 0.45; // course de remontée du train au début (m)
const DEGAGE = 0.2; // levée de la tige du haut après le dévissage (m)

/** Étapes de l'animation : début (s), durée (s), titre et texte. */
export const ETAPES = [
  { t: 0, d: 4, titre: 'Remonter le train', texte: 'Rotation arrêtée, tables ouvertes : l\'avance remonte le train jusqu\'à ce que le joint arrive aux tables.' },
  { t: 4, d: 3.5, titre: 'Fermer les tables', texte: 'Les vérins de tables referment les deux moitiés : les slip plates prennent les méplats de la tige du bas, les centreurs guident la tige du haut.' },
  { t: 7.5, d: 9, titre: 'Rotation inverse', texte: 'La tête tourne à gauche : la tige du haut se dévisse de la tige du bas, retenue par les tables. L\'avance suit le pas du filet (environ 15 tours).' },
  { t: 16.5, d: 3, titre: 'Dégager le joint', texte: 'Le filet est libre : la tête soulève la tige du haut. La tige du bas reste prise dans les tables.' },
  { t: 19.5, d: 3, titre: 'Joint dévissé', texte: 'Suite du travail (non animée) : dévisser la tige du saver sub et la sortir du mât.' },
];
export const DUREE = ETAPES.at(-1).t + ETAPES.at(-1).d;

const AXE_X = new THREE.Vector3(1, 0, 0);
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const phase = (t, i) => lisse((t - ETAPES[i].t) / ETAPES[i].d);

/** État de la machine à l'instant t (s). */
export function etat(t) {
  const monte = phase(t, 0), ferme = phase(t, 1), devisse = Math.min(1, Math.max(0, (t - ETAPES[2].t) / ETAPES[2].d)), degage = phase(t, 3);
  return {
    joint: X_JOINT - REMONTEE * (1 - monte), // épaulement de la tige du bas (repère du mât)
    ouverture: 1 - ferme, // 1 : tables ouvertes, 0 : fermées
    angle: devisse * TOURS * Math.PI * 2, // rotation inverse de la tête (rad)
    ecart: devisse * TOURS * PAS + degage * DEGAGE, // la tige du haut s'écarte du joint (m)
    tourne: t > ETAPES[2].t && t < ETAPES[2].t + ETAPES[2].d,
  };
}

export function etapeA(t) {
  let i = 0;
  ETAPES.forEach((e, k) => { if (t >= e.t) i = k; });
  return i;
}

/** Pièces (objets 3D) d'un sous-assemblage, par repère. */
const pieceDe = (noeud, ref) => (noeud?.userData.parts || []).filter((p) => p.userData.partRef === ref);

/**
 * Monte la scène dans container. Rend { viewer, poser(t), vue(nom), detruire() }.
 */
export function monter(container) {
  const model = buildProcedural(builders, 'F14');
  const root = model.root;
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
  // Ici le pied du mât (bas des tables ouvertes) : le sol de la galerie.
  const boite = new THREE.Box3();
  for (const { p } of bascule) if (['12', '26'].includes(p.userData.partRef)) boite.union(new THREE.Box3().setFromObject(p));
  const xSol = Number.isFinite(boite.min.x) ? boite.min.x : -0.4;

  // ---------------------------------------------------------------- mât debout, sol

  root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0),
  ));
  root.position.set(0, -xSol, -rodY);
  model.view = { dir: [0.8, 0.45, 1] };

  const viewer = new Viewer(container, { onHover: () => {}, onSelect: () => {} });
  viewer.setLabels(false);
  let courant = 0;
  // La visionneuse replace les pièces à leur position de repos (cadrage, éclatement) : la pose
  // courante est remise par-dessus.
  const applyAll = viewer._applyAll.bind(viewer);
  viewer._applyAll = () => { applyAll(); poser(courant); };
  viewer.setModel(model);
  viewer.grid.visible = false;

  const decor = new THREE.Group();
  decor.name = 'sol';
  // Sol de galerie : boue grise, déblais plus clairs autour du collet, trou foré.
  const boue = new THREE.MeshStandardMaterial({ color: 0x5c5b57, roughness: 0.96, metalness: 0 });
  const sol = new THREE.Mesh(new THREE.CircleGeometry(4, 64), boue);
  sol.rotation.x = -Math.PI / 2;
  decor.add(sol);
  const deblais = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.42, 48), new THREE.MeshStandardMaterial({ color: 0x6f6e69, roughness: 1 }));
  deblais.rotation.x = -Math.PI / 2;
  deblais.position.y = 0.002;
  decor.add(deblais);
  const trou = new THREE.Mesh(new THREE.CircleGeometry(0.07, 40), new THREE.MeshBasicMaterial({ color: 0x0b0b0b }));
  trou.rotation.x = -Math.PI / 2;
  trou.position.y = 0.003;
  decor.add(trou);
  // Paroi de la galerie derrière le mât : roc sombre couvert de grillage soudé (mailles de 10 cm),
  // comme sur les vidéos de chantier.
  const roc = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshStandardMaterial({ color: 0x3b3a38, roughness: 1 }));
  roc.position.set(0, 2, -1.3);
  decor.add(roc);
  const fils = [];
  for (let x = -3; x <= 3.001; x += 0.1) fils.push(x, 0, -1.27, x, 4, -1.27);
  for (let y = 0.05; y <= 4.001; y += 0.1) fils.push(-3, y, -1.27, 3, y, -1.27);
  const grillage = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(fils, 3)),
    new THREE.LineBasicMaterial({ color: 0x5f5e5a }));
  decor.add(grillage);
  viewer.scene.add(decor);

  // ---------------------------------------------------------------- pose

  function poser(t) {
    courant = t;
    const e = etat(t);
    const a = OPEN * e.ouverture;
    for (const { p, s } of bascule) p.rotation.x = s * a;
    for (const v of verins) {
      const d = v.bout(a).sub(v.A);
      v.p.rotation.x = Math.atan2(d.z, d.y);
      v.p.scale.set(1, d.length() / v.l0, 1);
    }
    // Train : tige du bas (épaulement au joint), tige suivante dessous, tige du haut au-dessus du joint.
    const xb = e.joint;
    bas.g.position.set(xb - L_TIGE, rodY, 0);
    const xh = xb + e.ecart;
    haut.g.position.set(xh, rodY, 0);
    haut.t.rotation.y = e.angle;
    // Le chariot porte le saver sub juste au-dessus de la tige du haut.
    const dx = xh + L_TIGE + SAVER_BAS - cx;
    for (const { p, base } of chariot) p.position.copy(base).addScaledVector(AXE_X, dx);
    fut.position.set(cx + dx, 0, 0);
    if (saver) saver.rotation.x = e.angle;
    viewer.invalidate();
  }

  const VUES = {
    ensemble: { pos: [3.6, 2.2, 4.6], cible: [0, 1.35, 0] },
    tables: { pos: [0.85, 0.75, 1.15], cible: [0, 0.32, 0.05] },
    tete: { pos: [1.1, 2.3, 1.5], cible: [0, 1.85, 0.1] },
  };
  const vue = (nom, instant = false) => {
    const v = VUES[nom] || VUES.ensemble;
    viewer.lookAt(v.pos, v.cible, { instant });
  };

  poser(0);
  vue('ensemble', true);
  return {
    viewer,
    poser,
    vue,
    detruire() {
      viewer.scene.remove(decor);
      decor.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      viewer.dispose();
    },
  };
}
