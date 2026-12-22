// Animation « Replier et déplier le mât » de la Cubex MRI 5200 (adresse #cubex-mri-5200.transport) :
// passage de la position de transport (mât couché vers l'arrière sur le toit) à la position de
// forage (mât debout, pied au sol), puis le retour en position de transport. La machine est celle de sa page
// (modèle refait, src/refonte/cubex-mri-5200, vue générale F04) : mêmes pièces, mêmes boyaux.
//
// Cinématique (manuel de la Cubex : F03, F04, F08, F14, F17 ; photos de terrain du mât replié) :
//   - le mât est boulonné sur la plaque d'extension F17, elle-même sur la bride (23) de
//     l'actionneur rotatif (15) ; l'actionneur tourne autour du tourillon transversal (axe Z),
//     au sommet des joues noires du support coulissant (25) ;
//   - les deux vérins de bascule (24, « dump cylinders ») poussent les leviers (17) calés sur le
//     tourillon : ils couchent le mât de 90° vers l'arrière, sur le toit, ou le relèvent ;
//   - le vérin d'avance d'extension (F14 rep. 6) fait glisser le mât sur la plaque F17 : il
//     pose le pied au sol pour forer et le remonte d'environ 60 cm avant de coucher le mât
//     (sinon le pied toucherait le sol en pivotant).
// L'actionneur rotatif (inclinaison de côté) et la glissière latérale ne servent pas au repli.
//
// Simulation continue, sans boucle : la séquence part du transport et y revient ; rien
// n'apparaît ni ne disparaît. Les boyaux qui vont de la machine au mât suivent le mouvement.
import * as THREE from 'three';
import * as S from '../viewer/shapes.js';
import { Viewer } from '../viewer/Viewer.js';
import { buildProcedural } from '../viewer/assembly.js';
import builders from '../refonte/cubex-mri-5200/index.js';
import { INCL } from '../refonte/cubex-mri-5200/outils.js';
import { MONTE } from '../refonte/cubex-mri-5200/boyaux.js';
import { repartir, tenirPatine } from './morceaux.js';

/** Bascule du mât en position de transport (rad, vers l'arrière). */
export const BASCULE_TRANSPORT = Math.PI / 2;

/** Étapes : début (s), durée (s), titre, texte, et l'état visé à la fin (bascule 0..1, extension 0..1). */
export const ETAPES = [
  { t: 0, d: 3, titre: 'Position de transport', texte: 'Mât couché vers l\'arrière sur le toit, pied remonté. La tête de rotation est sur le dessus, du côté avant.' },
  { t: 3, d: 9, titre: 'Relever le mât', texte: 'Les deux vérins de bascule sortent et poussent les leviers calés sur le tourillon : l\'actionneur rotatif et le mât pivotent de 90° jusqu\'à la verticale.' },
  { t: 12, d: 6, titre: 'Descendre le pied au sol', texte: 'Le vérin d\'avance d\'extension fait glisser le mât sur la plaque F17 : le pied descend d\'environ 60 cm et s\'appuie au sol.' },
  { t: 18, d: 3, titre: 'Prêt à forer', texte: 'Mât debout, pied au sol. L\'actionneur rotatif peut maintenant incliner le mât pour l\'angle du trou.' },
  { t: 21, d: 6, titre: 'Remonter le pied', texte: 'Pour le transport, le vérin d\'extension remonte d\'abord le mât sur sa plaque : le pied quitte le sol pour ne pas le toucher en pivotant.' },
  { t: 27, d: 9, titre: 'Coucher le mât sur le toit', texte: 'Les vérins de bascule rentrent : le mât pivote vers l\'arrière et se couche au-dessus du toit, pied vers l\'avant.' },
  { t: 36, d: 2, titre: 'Prêt pour le transport', texte: 'Mât replié : la machine peut se déplacer.' },
];
export const DUREE = ETAPES.at(-1).t + ETAPES.at(-1).d;

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const phase = (t, i) => lisse((t - ETAPES[i].t) / ETAPES[i].d);

// Hauteur du mât sur sa plaque F17 (m, comme l'option monte de F14) : pied au sol mât debout, puis 60 cm plus haut.
const MONTE_FORAGE = 0.111, REMONTE = 0.6;

/** État de la machine à l'instant t : bascule (rad, 0 = mât debout) et hauteur du mât sur sa plaque (m). */
export function etat(t) {
  const releve = phase(t, 1), descend = phase(t, 2), remonte = phase(t, 4), couche = phase(t, 5);
  const b = (1 - releve) + couche; // 1 : transport, 0 : debout
  const e = descend * (1 - remonte); // 1 : pied au sol
  return {
    bascule: b * BASCULE_TRANSPORT,
    monte: MONTE_FORAGE + (1 - e) * REMONTE,
  };
}

export function etapeA(t) {
  let i = 0;
  ETAPES.forEach((e, k) => { if (t >= e.t) i = k; });
  return i;
}

const piece = (noeud, ref) => (noeud?.userData.parts || []).filter((p) => p.userData.partRef === ref);
const Z = new THREE.Vector3(0, 0, 1);

// Relevé dans le modèle refait (feuille F08, repère de la machine avant sa mise au sol) : tourillon, vérins de bascule
// (œil du bas fixe, œil du haut au bout du levier, longueur du fût).
const PIV = new THREE.Vector3(1.225, 1.575, 0), BAS = new THREE.Vector3(1.13, 0.957, 0), LEVIER = new THREE.Vector3(1.178, 1.678, 0);
const L_FUT = 0.5;
const AXE_MAT = new THREE.Vector3(-Math.sin(INCL), Math.cos(INCL), 0); // le mât est dessiné penché de INCL vers l'arrière

// ---------------------------------------------------------------------------- boyaux

/**
 * Boyau qui suit le mât : le tube est retracé entre son bout côté machine et son bout côté mât, avec la même grosseur.
 * m : maillage du boyau (tube) ; s0, s1 : longueurs (m) entre lesquelles il plie ; avant s0 il ne bouge pas, après s1 il
 * est attaché au mât.
 */
function souple(m, bornes) {
  const g = (m.geometry = m.geometry.clone()), { tubularSegments: n, radialSegments: q, radius: r } = g.parameters;
  const P = g.attributes.position, N = g.attributes.normal, C = [], v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const c = new THREE.Vector3();
    for (let j = 0; j < q; j++) c.add(v.fromBufferAttribute(P, i * (q + 1) + j));
    C.push(c.multiplyScalar(1 / q));
  }
  const L = [0];
  for (let i = 1; i <= n; i++) L.push(L[i - 1] + C[i].distanceTo(C[i - 1]));
  const [s0, s1] = bornes(C, L), w = L.map((l) => lisse((l - s0) / Math.max(1e-3, s1 - s0)));
  const depart = v.fromBufferAttribute(N, 0).clone().negate();
  const K = C.map((c) => c.clone()), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3();
  m.frustumCulled = false; // sa boîte change avec le mât
  return (deplacer) => {
    for (let i = 0; i <= n; i++) if (w[i] > 0) K[i].copy(C[i]).lerp(deplacer(v.copy(C[i])), w[i]);
    A.copy(depart);
    for (let i = 0; i <= n; i++) {
      T.subVectors(K[Math.min(n, i + 1)], K[Math.max(0, i - 1)]).normalize();
      A.addScaledVector(T, -A.dot(T)).normalize();
      B.crossVectors(T, A);
      for (let j = 0; j <= q; j++) {
        const a = (j / q) * Math.PI * 2, k = i * (q + 1) + j;
        O.copy(A).multiplyScalar(-Math.cos(a)).addScaledVector(B, Math.sin(a));
        N.setXYZ(k, O.x, O.y, O.z);
        P.setXYZ(k, K[i].x + O.x * r, K[i].y + O.y * r, K[i].z + O.z * r);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  };
}

// ---------------------------------------------------------------------------- machine

/** Rend mobile le repli du mât du modèle F04 (racine de buildProcedural). Rend { poser(etat) }. */
export function animerTransport(root) {
  const f08 = piece(root, '5')[0], mat = piece(root, 'F14')[0], b9 = piece(root, '9')[0];
  if (!f08 || !mat || !b9) throw new Error('Cubex 5200 : châssis F08, mât F14 ou boyaux introuvables');
  root.updateMatrixWorld(true);
  const boite = new THREE.Box3(), haut = (p) => boite.setFromObject(p).min.y > 1.5;

  // Pièces qui tournent avec le mât autour du tourillon : actionneur, leviers, brides, axes du bout des leviers.
  const tournent = [...['15', '17', '22', '23'].flatMap((r) => piece(f08, r)), ...piece(f08, '16').filter(haut)];
  // Vérins de bascule : fût et valve d'équilibrage (14) sur l'œil du bas, tige au bout du levier.
  const d0 = LEVIER.clone().sub(BAS), l0 = d0.length(), a0 = Math.atan2(d0.y, d0.x), u0 = d0.clone().normalize();
  const vannes = piece(f08, '14'), v = new THREE.Vector3();
  const bascule = piece(f08, '24').map((p) => {
    const [tige] = repartir(p, (c) => (v.copy(c).setZ(0).sub(BAS).dot(u0) > L_FUT + 0.015 ? 1 : 0));
    const suite = S.cyl(0.0225, 0.2, 'chrome', { seg: 22 }); // rentrée dans le fût
    suite.position.copy(BAS).addScaledVector(u0, L_FUT - 0.095).setZ(boite.setFromObject(p).getCenter(v).z);
    suite.rotation.z = a0 - Math.PI / 2;
    tige.add(suite);
    return { p, tige };
  });

  // Mât : tout glisse sur la plaque F17 (5), sauf elle et le fût du vérin d'extension (6), pris sur elle.
  const glissent = mat.userData.parts.filter((p) => !['5', '6'].includes(p.userData.partRef)).map((p) => ({ p, y: p.position.y }));
  const v6 = piece(mat, '6')[0], [tige6] = repartir(v6, (c) => (c.y < 0.97 - MONTE ? 1 : 0));
  const suite6 = S.cyl(0.019, 0.2, 'chrome', { seg: 28 });
  suite6.position.set(-0.2345, 0.98 - MONTE + 0.09, 0.46);
  tige6.add(suite6);

  // Boyaux (9) : ceux du mât le suivent d'un bloc ; ceux qui viennent de la machine plient entre les deux.
  const surMat = new THREE.Group(), surPivot = new THREE.Group(), surVanne = new THREE.Group(), souples = [];
  const mecanique = b9.children.find((o) => o.isGroup) || b9, tubes = [];
  mecanique.traverse((o) => { if (o.isMesh && o.geometry.type === 'TubeGeometry' && o.userData.circuit) tubes.push(o); });
  const loin = 1.45, versMat = (c) => (c.x - 1.9) * Math.cos(INCL) + c.y * Math.sin(INCL);
  const PIVOT = [[1.153, 1.05, -0.008], [1.047, 2.075, -0.008], [1.559, 1.02, 0.528], [1.479, 1.796, 0.528]].map((p) => new THREE.Vector3(...p));
  const auPivot = (c, d) => PIVOT.some((p) => p.distanceTo(c) < d);
  const aVanne = (c) => c.x > 0.92 && c.x < 1.1 && c.y > 1.07 && c.y < 1.25 && Math.abs(c.z) < 0.31;
  const anneau = (o, i) => { // centre de l'anneau i du tube
    const { radialSegments: q } = o.geometry.parameters, c = new THREE.Vector3();
    for (let j = 0; j < q; j++) c.add(v.fromBufferAttribute(o.geometry.attributes.position, i * (q + 1) + j));
    return c.multiplyScalar(1 / q);
  };
  // Il plie sur au moins 90 cm, depuis le devant de la machine jusqu'à son premier appui sur le mât.
  const plis = (C, L) => {
    const fin = L.at(-1);
    let i1 = C.length - 1, i0 = 0;
    while (i1 > 0 && versMat(C[i1 - 1]) > -0.12) i1--;
    C.forEach((c, i) => { if (c.x < 0.95 && i < i1) i0 = i; });
    const s1 = i1 ? L[i1] : fin;
    return [Math.max(0, Math.min(L[i0], s1 - 0.9)), s1];
  };
  for (const o of tubes) {
    const A = anneau(o, 0), B = anneau(o, o.geometry.parameters.tubularSegments);
    if (aVanne(A) && aVanne(B)) surVanne.add(o);
    else if (aVanne(B)) souples.push({ plier: souple(o, (C, L) => [L.at(-1) - 0.35, L.at(-1)]), sur: 'vanne' });
    else if (A.x > loin && B.x > loin) surMat.add(o);
    else if (auPivot(B, 0.2)) souples.push({ plier: souple(o, plis), sur: 'pivot' });
    else if (B.x > loin) souples.push({ plier: souple(o, plis), sur: 'mat' });
  }
  for (const o of [...mecanique.children]) {
    if (tubes.includes(o)) continue;
    const [m, p, w] = repartir(o, (c) => (auPivot(c, 0.14) ? 2 : c.x > loin ? 1 : aVanne(c) ? 3 : 0), 3);
    surMat.add(m); surPivot.add(p); surVanne.add(w);
  }
  mecanique.add(surMat, surPivot, surVanne);

  const pos0 = mat.position.clone(), q0 = mat.quaternion.clone(), pivMat = PIV.clone().setY(PIV.y + mat.position.y);
  const R = new THREE.Quaternion(), Rv = new THREE.Quaternion(), B = new THREE.Vector3(), D = { mat: null, pivot: null, vanne: null };
  const tourner = (p, q, c) => { p.quaternion.copy(q); p.position.copy(c).sub(v.copy(c).applyQuaternion(q)); };
  const repos = { value: new THREE.Matrix4() }, T1 = new THREE.Matrix4(); // du mât déplacé à sa place de repos
  tenirPatine([mat, surMat, surPivot, ...tournent], repos);
  let derniere = '';

  function poser({ bascule: b, monte }) {
    const g = monte - MONTE;
    R.setFromAxisAngle(Z, b - INCL);
    for (const p of tournent) tourner(p, R, PIV);
    mat.position.copy(pos0).sub(pivMat).applyQuaternion(R).add(pivMat);
    mat.quaternion.copy(R).multiply(q0);
    for (const { p, y } of glissent) p.position.y = y + g;
    v.copy(AXE_MAT).multiplyScalar(g).sub(pivMat); // glisse, puis tourne autour du tourillon : l'inverse, pour la patine
    repos.value.makeRotationFromQuaternion(R).multiply(T1.makeTranslation(v.x, v.y, v.z)).premultiply(T1.makeTranslation(pivMat.x, pivMat.y, pivMat.z)).invert();
    tige6.position.y = g;
    // Vérins de bascule : le fût vise le bout du levier, la tige y reste attachée.
    B.copy(LEVIER).sub(PIV).applyQuaternion(R).add(PIV).sub(BAS);
    Rv.setFromAxisAngle(Z, Math.atan2(B.y, B.x) - a0);
    for (const { p, tige } of bascule) { tourner(p, Rv, BAS); tige.position.copy(u0).multiplyScalar(B.length() - l0); }
    for (const p of [...vannes, surVanne]) tourner(p, Rv, BAS);
    tourner(surPivot, R, PIV);
    tourner(surMat, R, PIV);
    surMat.position.add(v.copy(AXE_MAT).multiplyScalar(g).applyQuaternion(R));
    // Boyaux retracés seulement quand le mât bouge.
    const cle = `${b.toFixed(4)}|${monte.toFixed(4)}`;
    if (cle === derniere) return;
    derniere = cle;
    D.mat = (c) => c.addScaledVector(AXE_MAT, g).sub(PIV).applyQuaternion(R).add(PIV);
    D.pivot = (c) => c.sub(PIV).applyQuaternion(R).add(PIV);
    D.vanne = (c) => c.sub(BAS).applyQuaternion(Rv).add(BAS);
    for (const { plier, sur } of souples) plier(D[sur]);
  }
  return { poser, compte: { souples: souples.length, surMat: surMat.children.length, surVanne: surVanne.children.length } };
}

// ---------------------------------------------------------------------------- scène du site

/**
 * Monte la scène dans container : la Cubex 5200 complète (F04) sur le sol de la galerie.
 * Rend { viewer, poser(t), vue(nom), detruire() }.
 */
export function monter(container) {
  const model = buildProcedural(builders, 'F04');
  const anim = animerTransport(model.root);
  model.view = { dir: [0.9, 0.5, 1.2] };

  const viewer = new Viewer(container, { onHover: () => {}, onSelect: () => {} });
  viewer.setLabels(false);
  let courant = 0;
  const applyAll = viewer._applyAll.bind(viewer);
  viewer._applyAll = () => { applyAll(); poser(courant); };
  viewer.setModel(model);
  viewer.grid.visible = false;

  const decor = new THREE.Group();
  decor.name = 'sol';
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x5c5b57, roughness: 0.96, metalness: 0 }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.y = -0.001;
  decor.add(sol);
  viewer.scene.add(decor);

  function poser(t) {
    courant = t;
    anim.poser(etat(t));
    viewer.invalidate();
  }

  const VUES = {
    ensemble: { pos: [3.4, 3.2, 6.4], cible: [0.2, 1.3, 0] },
    cote: { pos: [0.6, 1.9, 7.4], cible: [0.4, 1.4, 0] },
    pivot: { pos: [2.6, 2.0, 2.2], cible: [1.45, 1.45, 0] },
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

/** Vue conseillée au début d'une étape (lecture automatique), ou null. */
export function vueEtape(i) {
  return { 1: 'cote', 4: 'pivot', 6: 'ensemble' }[i] || null;
}
