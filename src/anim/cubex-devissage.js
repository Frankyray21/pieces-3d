// Animation « Dévisser une tige » de la Cubex MRI 5200 dans le site : la même machine que sur sa page (modèle refait,
// src/refonte/cubex-mri-5200, feuille F14), mât debout, sol, paroi grillagée. La séquence et ses étapes viennent de
// cubex-mat.js (elles servent aussi à l'export Unreal et à la page Simulation, qui gardent leur propre mât).
//
// Repère du mât refait : X vers l'avant, Y le long du mât (0 au pied), axe des tiges à X = AXE, Z = 0. Les pièces y sont
// dessinées tables ouvertes ; elles tournent et coulissent ici sans changer de forme.
import * as THREE from 'three';
import * as S from '../viewer/shapes.js';
import { Viewer } from '../viewer/Viewer.js';
import { buildProcedural } from '../viewer/assembly.js';
import builders from '../refonte/cubex-mri-5200/index.js';
import { AXE } from '../refonte/cubex-mri-5200/tete.js';
import { finirMat } from '../refonte/cubex-mri-5200/finitions.js';
import { tige as tigeIth } from '../refonte/train-forage-ith/tiges.js';
import { etat } from './cubex-mat.js';
import { repartir } from './morceaux.js';

export { ETAPES, DUREE, etapeA } from './cubex-mat.js';

/** Vue conseillée au début d'une étape (lecture automatique) : le joint de près, tout le mât quand le train monte. */
export function vueEtape(i) {
  return { 1: 'tables', 3: 'ensemble', 5: 'tables', 7: 'ensemble' }[i] || null;
}

const AXE_Y = new THREE.Vector3(0, 1, 0);
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

// Tables (F15), relevées dans le modèle refait : axe d'articulation, centre de la prise (tables ouvertes), sens du
// coulissement des centreurs et de la slip plate (vers la tige).
const PIV = [0.1, 0.347], PRISE = [0.62, 0.505], VERS = [0.891, -0.454];
const angle = ([x, z]) => Math.atan2(z - PIV[1], x - PIV[0]);
const FERME = angle(PRISE) - angle([AXE, 0]); // rotation qui amène la prise sur l'axe des tiges
const COURSE_CENTREUR = 0.036, COURSE_PLAQUE = 0.097; // vérins 8 et 6 : la prise arrive contre la tige
const TOURNENT = ['12', '26', '1', '3', '5', '6', '7', '8', '9', '10', '11', '14', '15', '16'];
const V20 = { A: [-0.157, 0.14], B: [0.016, 0.395] }; // vérin de table : œil fixe, œil sur la table ouverte

// Tiges de 3 1/2 po, 5 pi : la deuxième entaille plate du haut (axe à 96 mm sous l'épaulement) est dans la slip plate.
const L_TIGE = 5 * 0.3048, HAUT_PLAQUE = 0.299, JOINT = HAUT_PLAQUE + 0.096;
const SAVER = 1.3622; // bout du saver sub, tête au repos (F18)
const X_JOINT = 0.1; // hauteur du joint dans etat() (repère de l'ancien mât)
const PIED = -0.07; // dessous du couvercle de pied (29) : le sol

const piece = (noeud, ref) => (noeud?.userData.parts || []).filter((p) => p.userData.partRef === ref);

/**
 * Rend mobile le mât refait (racine de F14) : tables, centreurs, slip plate, tête, vérin d'avance, et y pose les deux
 * tiges. Rend { poser(t), hauteurTete(t) }.
 */
export function animerMat(root) {
  const f15 = piece(root, '4')[0], f18 = piece(root, '1')[0];

  // ---------------------------------------------------------------- tables
  // Place d'un objet dans sa table (repère ouvert, côté droit) : v = distance à la prise vers le fond de la table.
  const boite = new THREE.Box3(), c = new THREE.Vector3();
  const centre = (p) => boite.setFromObject(p).getCenter(c);
  root.updateMatrixWorld(true);
  const fond = (q, s) => (PRISE[0] - q.x) * VERS[0] + (PRISE[1] - q.z * s) * VERS[1];
  const tables = [];
  for (const ref of TOURNENT) for (const p of piece(f15, ref)) {
    const q = centre(p), s = Math.sign(q.z), v = fond(q, s);
    const course = ref === '1' || ref === '5' ? COURSE_PLAQUE : ref === '3' || (ref === '7' && v < 0.25) ? COURSE_CENTREUR : 0;
    const t = { p, s, course };
    if (ref === '8' || ref === '6') { // corps du vérin fixe dans la table ; tige et chape sortent avec la prise
      const [v0, L, y] = ref === '8' ? [0.327, 0.155, 0.294] : [0.318, 0.2, 0.3445];
      const u = ref === '8' ? 0 : 0.118 * Math.sign((q.x - PRISE[0]) * -VERS[1] + (q.z * s - PRISE[1]) * VERS[0]);
      t.sortie = ref === '8' ? COURSE_CENTREUR : COURSE_PLAQUE;
      [t.bout] = repartir(p, (k) => (v0 - fond(k, s) > 0.7 * L ? 1 : 0));
      const suite = S.cyl(0.008, t.sortie, 'chrome', { axis: 'x', seg: 18 }), w = v0 - 0.62 * L + t.sortie / 2; // rentrée dans le corps
      suite.position.set(PRISE[0] - u * VERS[1] - w * VERS[0], y, s * (PRISE[1] + u * VERS[0] - w * VERS[1]));
      suite.rotation.y = -Math.atan2(s * VERS[1], VERS[0]);
      t.bout.add(suite);
    }
    tables.push(t);
  }
  // Vérins de table (20) : le corps pivote sur son œil fixe, la tige suit l'oreille de la table.
  const dir0 = [V20.B[0] - V20.A[0], V20.B[1] - V20.A[1]], l0 = Math.hypot(...dir0), a0 = Math.atan2(dir0[1], dir0[0]);
  const rB = Math.hypot(V20.B[0] - PIV[0], V20.B[1] - PIV[1]), aB = Math.atan2(V20.B[1] - PIV[1], V20.B[0] - PIV[0]);
  const verins = piece(f15, '20').map((p) => {
    const s = Math.sign(centre(p).z);
    const [bout] = repartir(p, (k) => (((k.x - V20.A[0]) * dir0[0] + (k.z * s - V20.A[1]) * dir0[1]) / l0 > 0.72 * l0 ? 1 : 0));
    const suite = S.cyl(0.0145, 0.1, 'chrome', { axis: 'x', seg: 20 }), l = 0.65 * l0 - 0.05;
    suite.position.set(V20.A[0] + (dir0[0] / l0) * l, 0.23, s * (V20.A[1] + (dir0[1] / l0) * l));
    suite.rotation.y = -s * a0;
    bout.add(suite);
    return { p, s, bout };
  });

  // ---------------------------------------------------------------- tête, chariot, vérin d'avance
  const chariot = [...piece(root, 'F16'), f18, ...piece(root, '2')];
  const saver = piece(f18, '1')[0];
  // Vérin d'avance (3) : le fût suit le chariot, ses deux tiges télescopiques sortent vers les attaches du mât. Son bas
  // est raccourci de 34,5 cm : sur le dessin, il toucherait le bloc de pied avant que la tête arrive au joint.
  const v3 = piece(root, '3')[0], fut = new THREE.Group(), RACC = 0.345, BAS = 0.985 + RACC, HAUT = 2.238, x3 = -0.036;
  const larg = (o) => { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; return b.max.z - b.min.z; }, mailles = [];
  v3.traverse((o) => { if (o.isMesh) mailles.push(o); });
  const rouge = mailles.reduce((a, o) => (larg(o) > larg(a) ? o : a)); // le fût et son tourillon, le plus large des morceaux
  rouge.geometry = rouge.geometry.clone();
  const Pr = rouge.geometry.attributes.position;
  for (let i = 0; i < Pr.count; i++) if (Pr.getY(i) < 1.4) Pr.setY(i, Pr.getY(i) + RACC);
  for (const o of [...v3.children]) v3.remove(o);
  fut.add(rouge);
  for (const y of [1.06 + RACC, 2.16]) fut.add(S.at(S.nut(0.03, 0.016, 'zinc', { axis: 'x' }), [x3 + 0.125, y, -0.035]));
  const cyl = (y0, y1, r, m, seg) => S.at(S.cyl(r, y1 - y0, m, { seg }), [x3, (y0 + y1) / 2, 0]);
  v3.add(fut, cyl(0.35, 3.1, 0.0255, 'chrome', 32), cyl(0.327, 0.36, 0.034, 'steel', 32), S.at(S.nut(0.075, 0.03, 'zinc'), [x3, 0.3, 0]), cyl(3.045, 3.1, 0.055, 'steel', 40));
  const etage = () => { const g = new THREE.Group(); g.add(S.cyl(0.0505, 1, 'chrome', { seg: 40 })); g.position.x = x3; v3.add(g); return g; };
  const dessous = etage(), dessus = etage(), collet = cyl(-0.022, 0, 0.0545, 'steel', 40);
  v3.add(collet);
  const etirer = (g, y0, y1) => { g.scale.y = Math.max(0.001, y1 - y0); g.position.y = (y0 + y1) / 2; };

  // ---------------------------------------------------------------- tiges
  // Les méplats de chaque tige sont tournés vers les côtés de la slip plate une fois les tables fermées.
  const cote = angleMeplat(FERME);
  const tiges = ['jaune', 'noir'].map((couleur) => {
    const g = new THREE.Group(), t = tigeIth(5, couleur, '3-1-2');
    g.add(t);
    g.position.x = AXE;
    root.add(g);
    return { g, t, a: meplatDe(t) - cote };
  });
  const [haut, bas] = tiges;

  const R = new THREE.Quaternion(), v = new THREE.Vector3();
  const tourner = (p, a, x, z) => { // autour de l'axe vertical (x, z)
    p.quaternion.setFromAxisAngle(AXE_Y, a);
    p.position.set(x, 0, z).sub(v.set(x, 0, z).applyQuaternion(p.quaternion));
  };
  function poser(t) {
    const e = etat(t), f = 1 - e.ouverture, tour = FERME * lisse(f / 0.8), prise = lisse((f - 0.8) / 0.2);
    for (const { p, s, course, bout, sortie } of tables) {
      tourner(p, s * tour, PIV[0], s * PIV[1]);
      const k = course * prise;
      if (k) p.position.add(v.set(VERS[0] * k, 0, s * VERS[1] * k).applyQuaternion(R.setFromAxisAngle(AXE_Y, s * tour)));
      bout?.position.set(VERS[0] * sortie * prise, 0, s * VERS[1] * sortie * prise);
    }
    const B = [PIV[0] + rB * Math.cos(aB - tour), PIV[1] + rB * Math.sin(aB - tour)], d = [B[0] - V20.A[0], B[1] - V20.A[1]];
    const l = Math.hypot(...d), da = Math.atan2(d[1], d[0]) - a0;
    for (const { p, s, bout } of verins) {
      tourner(p, -s * da, V20.A[0], s * V20.A[1]);
      bout.position.set((dir0[0] / l0) * (l - l0), 0, (s * dir0[1] / l0) * (l - l0));
    }
    const y = (x) => x - X_JOINT + JOINT, dy = y(e.saver) - SAVER;
    for (const p of chariot) p.position.y = dy;
    tourner(saver, e.angSaver, AXE, 0);
    fut.position.y = dy;
    etirer(dessous, Math.max(0.355, BAS + dy - 0.636), BAS + dy + 0.02);
    const sommet = Math.min(3.045, HAUT + dy + 0.357);
    etirer(dessus, HAUT + dy - 0.02, sommet);
    collet.position.y = sommet - 0.011;
    haut.g.position.y = y(e.haut);
    haut.t.rotation.y = haut.a + e.angHaut;
    bas.g.position.y = y(e.bas);
    bas.t.rotation.y = bas.a;
  }
  return { poser, hauteurTete: (t) => etat(t).saver - X_JOINT + JOINT + 0.24 };
}

/** Direction (angle autour de Y) de la normale des côtés de la slip plate, table gauche fermée. */
function angleMeplat(ferme) {
  const v = new THREE.Vector3(-VERS[1], 0, -VERS[0]).applyAxisAngle(AXE_Y, -ferme);
  return Math.atan2(v.z, v.x);
}
/** Direction de la normale des méplats d'une tige, à l'entaille prise par la slip plate ; sens : rotation de Y inversée. */
function meplatDe(t) {
  const v = new THREE.Vector3(), M = new THREE.Matrix4();
  t.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(t.matrixWorld).invert();
  let c = 0, s = 0;
  t.traverse((o) => {
    if (!o.isMesh) return;
    M.multiplyMatrices(inv, o.matrixWorld);
    const P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M);
      const r = Math.hypot(v.x, v.z);
      if (Math.abs(v.y - (L_TIGE - 0.096)) > 0.02 || r > 0.0385 || r < 0.0375) continue;
      const a = Math.atan2(v.z, v.x);
      c += Math.cos(2 * a); s += Math.sin(2 * a);
    }
  });
  return Math.atan2(s, c) / 2;
}

/**
 * Monte la scène dans container. Rend { viewer, poser(t), vue(nom), detruire() }.
 */
export function monter(container) {
  const model = buildProcedural(builders, 'F14');
  const root = model.root;
  finirMat(root); // mêmes cordons de soudure que sur la machine entière
  const anim = animerMat(root);
  // Mât debout face à la caméra, axe des tiges à l'origine, pied sur le sol de la galerie (y = 0).
  root.rotation.y = -Math.PI / 2;
  root.position.set(0, -PIED, -AXE);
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
    anim.poser(t);
    viewer.invalidate();
  }

  const VUES = {
    ensemble: { pos: [3.6, 2.2, 4.6], cible: [0, 1.35, 0] },
    tables: { pos: [0.85, 0.85, 1.15], cible: [0, 0.42, 0.05] },
  };
  // Tête : à sa hauteur du moment (basse en fin de forage, remontée d'une tige ensuite).
  const tete = () => { const y = anim.hauteurTete(courant) - PIED; return { pos: [1.1, y + 0.45, 1.5], cible: [0, y, 0.1] }; };
  const vue = (nom, instant = false) => {
    const v = nom === 'tete' ? tete() : VUES[nom] || VUES.ensemble;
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
