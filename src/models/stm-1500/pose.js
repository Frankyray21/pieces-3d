// Assistant de pose de la foreuse STM-1500 (assemblage P010) pour les unités réelles du registre
// (docs/registre.md) : construit la foreuse du manuel (builder P010 du modèle de type, sans rien y changer), puis la
// pose dans la configuration relevée sur les photos d'une machine précise, en modèle statique du site.
//
// La pose suit le squelette de l'export animé (rig.js : resolve, pose, BONES) : bascule sur le tube avant ou
// arrière, relevage, avance de la table et de la tête, vérins de bascule pointés de leur chape à la patte du
// support, capot du treuil. S'y ajoutent ce que le squelette ne pose pas en statique :
// — rallonge sortie (page 1.01, « with extension », 5 608 mm au lieu de 4 202) : rallonge réglable UM-064-116C dans
//   le raccord de mât UM-064-160C, broche UM-064-125C ; le pivot de poulie (P015) et la poulie (P017) reculent avec
//   elle, le guide de tiges (P016) reste sur le connecteur ;
// — câble du treuil refait dans la pose : du guide-câble du treuil (P042) au réa bas, réa haut, rouleau du guide de
//   tiges ;
// — jambes UM-064-400D (page 1.10), d'un ancrage du traîneau à un ancrage de la poutre, en repère 14 de P010 ;
// — boyaux de la foreuse tendus entre deux corps (userData.branche de drill.js, ou userData.skin) : raccords posés avec
//   leur corps, tracé refait entre les deux ; boyaux du moteur du treuil rebranchés quand le treuil est avancé.
// Les pièces gardent leurs repères (sélection, liste, contrôle des quantités) : seule leur position change.
//
// Usage, dans le builder P010 d'une unité (src/models/<unité>/index.js) :
//   import base from '../stm-1500/index.js';
//   import { foreusePosee } from '../stm-1500/pose.js';
//   const POSE = { valeurs: { basculeBas: 37 * DEG, relevage: 0.1 }, rallonge: 1.406, jambes: { … } };
//   const P010 = (api) => foreusePosee(api, base, POSE);
// La racine posée porte userData.pose : matrices (repère de la foreuse) de chaque corps du squelette, à reprendre
// dans la vue d'ensemble pour y placer ce qui suit la foreuse (tige, boyaux) : voir poseDe() et pointPose().
// Le modèle de type stm-1500 n'appelle jamais ce fichier : ses vues ne changent pas.
import * as THREE from 'three';
import { resolve, pose, REST } from './rig.js';
import { MECA } from './drill.js';
import { cableGuide, tangente, arcPts } from './winch.js';
import { boyauBranche } from './boyaux-machine.js';
import REFS from './refs.js';

const DEG = Math.PI / 180;
const RR = 0.0375; // centre du câble posé sur le col du rouleau du guide de tiges (drill.js)

/**
 * Réglages d'une pose (toutes les grandeurs sont facultatives) :
 * @typedef {object} PoseForeuse
 * @property {object} valeurs grandeurs du squelette (rig.js, REST) : basculeBas, basculeHaut, relevage (m), avance (m),
 *   capot (rad, ajouté à l'angle du capot du modèle), report… ; rallonge, cable et jambes du squelette sont ignorés ici.
 * @property {number} rallonge sortie de la rallonge réglable (m) : 0 = rentrée (page 1.02), 1,406 = cote « with
 *   extension » de la page 1.01.
 * @property {object} jambes { bas: [x, y, |z|] ancrage sur le traîneau, haut: [x, y, |z|] ancrage sur la poutre au
 *   repos (repère de la foreuse à 0°, il suit le mât), matiere: matériau des tubes (noir au manuel) } ; absent : non posées.
 * @property {string[]} sans repères de P010 non montés sur l'unité (ex. ['20'] : émerillon retiré).
 * @property {object} couleurs { repère: matériau } : matériau des pièces d'un repère (couleur relevée sur les photos) ;
 *   nom de la bibliothèque ou matériau THREE déjà fait (ex. peinture plus terne et rouillée, voir withFinish).
 * @property {object} moteur matériau de la fonte du moteur de rotation, relevé sur les photos ; absent : noir du manuel.
 * @property {object} usure { repère: { graisse, frotte, neuve, haut } } : profil d'usure des maillages d'un repère
 *   (userData.usureProfil, src/viewer/usure.js), pour une unité plus grasse ou plus usée par endroits ; absent : profil
 *   par défaut de l'usure de l'unité.
 */

/** Matrices d'une racine posée (userData.pose) → Map nom de corps → Matrix4. */
export function poseDe(racine) {
  const m = new Map();
  for (const [k, a] of Object.entries(racine.userData.pose || {})) m.set(k, new THREE.Matrix4().fromArray(a));
  return m;
}
/** Point p (repère de la foreuse au repos) porté par le corps c, dans la pose J (Map de poseDe). */
export function pointPose(J, c, p) {
  return new THREE.Vector3(...p).applyMatrix4(J.get(c) || new THREE.Matrix4());
}

/**
 * Construit la foreuse P010 du modèle de type puis la pose. À appeler depuis un builder P010 : (api) => foreusePosee(api, builders, réglages).
 * Renvoie le résultat du builder du modèle de type (vue), la racine portant userData.pose.
 */
export function foreusePosee(api, builders, reglages = {}) {
  const sans = new Set(reglages.sans || []);
  let racine = null;
  const objets = [];
  // Interception des pièces : on retrouve la racine de l'assemblage et on écarte les repères non montés.
  const a2 = {
    ...api,
    part(ref, obj, ...reste) {
      if (sans.has(String(ref))) return obj;
      const o = api.part(ref, obj, ...reste);
      racine = o.parent;
      objets.push(o);
      return o;
    },
    add(obj) { const o = api.add(obj); racine = o.parent; return o; },
  };
  const meta = builders.P010(a2, {}) || {};
  if (!racine) throw new Error('pose : P010 n\'a enregistré aucune pièce');
  racine.userData.isAssembly = true;
  racine.userData.assemblyId = 'P010';
  const rallonge = reglages.rallonge || 0;

  // Rallonge sortie : pièces ajoutées au repère 10 (UM-064-200C), pivot et poulie reculés.
  const rep10 = objets.find((o) => o.userData.partRef === REFS.P010['UM-064-200C']);
  if (rallonge > 0 && rep10) {
    rep10.traverse((o) => {
      if (o.userData.assemblyId === 'P015' || o.userData.assemblyId === 'P017') o.userData.body = 'RallongeBout';
    });
    rep10.updateMatrixWorld(true);
    const ext = rallongeReglable(api, rallonge);
    // Les pièces de la rallonge sont décrites dans le repère de la foreuse : ramenées dans celui du repère 10.
    ext.applyMatrix4(new THREE.Matrix4().copy(rep10.matrixWorld).invert());
    rep10.add(ext);
  }

  const bones = resolve(racine, builders);
  const v = { ...REST, ...(reglages.valeurs || {}), rallonge: 1, cable: 1, jambes: 0, boyauxTreuil: 1, emerillon: 1, tige: 0 };
  const J = pose(bones, v);
  const T = new THREE.Matrix4().makeTranslation(-rallonge, 0, 0);
  J.set('RallongeBout', J.get('Rallonge').clone().multiply(T));
  // Réas : immobiles en statique, reculés avec la poulie.
  for (const r of ['Rea_Bas', 'Rea_Haut']) J.set(r, J.get('RallongeBout').clone());

  // Corps : position voulue = J(corps) × position de repos, du haut vers le bas de l'arbre.
  racine.updateMatrixWorld(true);
  const repos = new Map();
  racine.traverse((o) => repos.set(o, o.matrixWorld.clone()));
  const cables = [], peaux = [], branches = [];
  racine.traverse((o) => {
    if (o.userData.branche) branches.push(o);
    else if (o.userData.skin) (o.userData.skin.a === 'Cable' ? cables : peaux).push(o);
  });
  const ordre = [];
  racine.traverse((o) => { if (o !== racine && o.userData.body && J.has(o.userData.body)) ordre.push(o); });
  for (const o of ordre) {
    // Le parent est déjà posé (traverse : parents d'abord) ; sa matrice monde est à jour.
    o.parent.updateMatrixWorld(true);
    const voulu = J.get(o.userData.body).clone().multiply(repos.get(o));
    const local = new THREE.Matrix4().copy(o.parent.matrixWorld).invert().multiply(voulu);
    local.decompose(o.position, o.quaternion, o.scale);
    o.updateMatrixWorld(true);
  }
  racine.updateMatrixWorld(true);

  // Boyaux entre deux corps : ligne centrale refaite, bouts rigides avec leur corps, partie libre interpolée.
  for (const t of peaux) refaireBoyau(t, J, repos.get(t));
  // Boyaux branchés (boyaux-machine.js) : raccords posés avec leur corps, courbe refaite entre les deux.
  for (const t of branches) refaireBranche(t, J, (v.treuilAvance || 0) > 0.01);
  // Câble du treuil : recalculé dans la pose.
  for (const c of cables) refaireCable(c, J, rallonge, v.treuilAvance || 0);

  // Jambes UM-064-400D (repère 14 de P010).
  if (reglages.jambes) {
    const P = (pn, obj) => api.part(REFS.P010[pn], obj, [0, 0, obj.position.z > 0 ? 0.4 : -0.4]);
    for (const s of [1, -1]) {
      const { bas, haut } = reglages.jambes;
      const A = new THREE.Vector3(bas[0], bas[1], s * bas[2]);
      const B = pointPose(J, 'Mat', [haut[0], haut[1], s * haut[2]]);
      P('UM-064-400D', jambe(api, A, B, reglages.jambes.matiere));
    }
  }

  // Couleurs relevées sur les photos (matériau des pièces d'un repère, sans toucher aux matériaux partagés).
  for (const [ref, matiere] of Object.entries(reglages.couleurs || {})) {
    for (const o of objets) if (o.userData.partRef === ref) repeindre(api, o, matiere);
  }

  // Moteur hydraulique de rotation (AA6VM, page 2.2) : fonte noire au manuel, peinte autrement sur certaines unités.
  if (reglages.moteur) {
    const noir = api.S.box(0.01, 0.01, 0.01, 'blackCast').material;
    for (const o of objets) if (o.userData.partRef === '9') o.traverse((q) => {
      if (q.userData.partRef !== REFS.P048.AA6VM || q === o) return;
      q.traverse((m) => { if (m.isMesh && m.material === noir) m.material = reglages.moteur; });
    });
  }

  // Profil d'usure par repère (graisse, frottement), lu par usureCubex sur chaque maillage.
  for (const [ref, profil] of Object.entries(reglages.usure || {})) {
    for (const o of objets) if (o.userData.partRef === ref) o.traverse((m) => {
      if (!m.isMesh) return;
      m.userData.usureProfil = { ...profil };
      if (profil.haut != null) m.userData.hautUsure = profil.haut; // hauteur d'usure fixe : boue par plaques, pas en couche pleine
    });
  }

  racine.userData.pose = Object.fromEntries([...J].map(([k, m]) => [k, m.toArray()]));
  racine.userData.poseValeurs = { ...v, rallongeSortie: rallonge };
  return meta;
}

/** Remplace le matériau rouge (peinture) des maillages d'un objet par un autre matériau de la bibliothèque. */
function repeindre(api, obj, matiere) {
  const rouge = api.S.box(0.01, 0.01, 0.01, 'red').material;
  const neuf = api.S.box(0.01, 0.01, 0.01, matiere).material;
  obj.traverse((m) => { if (m.isMesh && m.material === rouge) m.material = neuf; });
}

/**
 * Rallonge réglable sortie de s (m), repère de la foreuse au repos : raccord de mât UM-064-160C boulonné sur la plaque
 * arrière du connecteur, rallonge réglable UM-064-116C (tube carré percé de trous de réglage) qui y coulisse,
 * broche UM-064-125C à travers le raccord, plaque du bout où se visse la plaque de base du pivot de poulie.
 */
function rallongeReglable(api, s) {
  const { box, cyl, group, at } = api.S;
  const x0 = MECA.roller[0] + 0.21 - 0.279; // face arrière de la plaque arrière du connecteur (d = 0,279)
  const y = 0.82, h = 0.1, w = 0.1; // axe et section de la rallonge (page 1.01, vue « with extension »)
  const x1 = x0 - s; // plaque du bout (plaque de base du pivot reculée de s)
  const raccord = 0.3;
  const trous = [];
  for (let x = x0 - raccord - 0.1; x > x1 + 0.12; x -= 0.15) trous.push(at(cyl(0.012, w + 0.004, 'black', { axis: 'z', seg: 12 }), [x, y, 0]));
  return group(
    at(box(raccord, h + 0.024, w + 0.024, 'red', { r: 0.004 }), [x0 - raccord / 2, y, 0]), // raccord de mât 160C
    at(box(0.02, 0.2, 0.18, 'red', { r: 0.003 }), [x0 - 0.01, y, 0]), // semelle du raccord contre la plaque arrière
    at(box(x0 - raccord / 2 - x1, h, w, 'red', { r: 0.004 }), [(x0 - raccord / 2 + x1) / 2, y, 0]), // rallonge 116C
    at(box(0.02, 0.26, 0.2, 'red', { r: 0.003 }), [x1 + 0.01, 0.8, 0]), // plaque du bout (pivot de poulie)
    ...trous,
    at(cyl(0.0127, w + 0.08, 'steel', { axis: 'z', seg: 14 }), [x0 - raccord + 0.08, y, 0]), // broche 125C
  );
}

/** Jambe UM-064-400D de A à B : section du bas à œil, centrale, réglable filetée à œil, axes 01503 (comme scripts/export-anim.mjs). */
export function jambe(api, A, B, m = 'black') {
  const S = api.S, L = A.distanceTo(B);
  const g = S.group(
    S.at(S.ring(0.03, 0.0105, 0.03, m, { axis: 'z', seg: 20 }), [0, 0, 0]),
    S.at(S.cyl(0.0215, 0.62, m, { axis: 'x', seg: 20 }), [0.335, 0, 0]),
    S.at(S.cyl(0.03, L - 0.78, m, { axis: 'x', seg: 24 }), [0.5 + (L - 0.78) / 2, 0, 0]),
    S.at(S.cyl(0.016, 0.3, 'steel', { axis: 'x', seg: 16 }), [L - 0.18, 0, 0]),
    S.at(S.nut(0.05, 0.03, m, { axis: 'x' }), [L - 0.265, 0, 0]),
    S.at(S.ring(0.03, 0.0105, 0.03, m, { axis: 'z', seg: 20 }), [L, 0, 0]),
    ...[0, L].map((x) => S.at(S.cyl(0.0095, 0.11, 'steel', { axis: 'z', seg: 12 }), [x, 0, 0])),
  );
  // Axe X de la jambe vers B, axe Z (axes des œils) gardé le plus près possible de Z.
  const ex = B.clone().sub(A).normalize();
  const ez = new THREE.Vector3(0, 0, 1).addScaledVector(ex, -ex.z).normalize();
  const ey = ez.clone().cross(ex);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez));
  g.position.copy(A);
  return g;
}

/** Ligne centrale d'un tube (TubeGeometry) : n + 1 points, repère monde de repos. */
function ligne(t, Mrepos, n) {
  const c = t.geometry.parameters.path;
  return Array.from({ length: n + 1 }, (_, k) => c.getPointAt(k / n).applyMatrix4(Mrepos));
}

/** Nouvelle géométrie du tube t le long des points monde pts (le tube garde son rayon et ses segments). */
function retuber(t, pts, centripete = true) {
  const { tubularSegments, radius, radialSegments, closed } = t.geometry.parameters;
  const inv = new THREE.Matrix4().copy(t.matrixWorld).invert();
  const loc = pts.map((p) => p.clone().applyMatrix4(inv));
  const courbe = new THREE.CatmullRomCurve3(loc, false, centripete ? 'centripetal' : 'catmullrom', 0.5);
  const geo = new THREE.TubeGeometry(courbe, tubularSegments, radius, radialSegments, closed);
  if (t.geometry.userData) geo.userData = { ...t.geometry.userData };
  t.geometry.dispose();
  t.geometry = geo;
}

const lisse = (k) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };

/** Boyau tendu entre deux corps (userData.skin { a, b, u }) : chaque point suit a, b, ou un mélange des deux. */
function refaireBoyau(t, J, Mrepos) {
  const { a, b, u } = t.userData.skin;
  const Ja = J.get(a) || new THREE.Matrix4(), Jb = J.get(b) || new THREE.Matrix4();
  const n = 60;
  const pts = ligne(t, Mrepos, n).map((p, k) => {
    const w = lisse((k / n - u[0]) / (u[1] - u[0]));
    return p.clone().applyMatrix4(Ja).multiplyScalar(1 - w).add(p.clone().applyMatrix4(Jb).multiplyScalar(w));
  });
  // Embouts (maillage enfant, les deux bouts fusionnés) : chaque sommet suit le corps de son bout.
  const bouts0 = ligne(t, Mrepos, 1);
  t.updateMatrixWorld(true);
  for (const e of t.children) {
    if (!e.isMesh) continue;
    const Mr = Mrepos.clone().multiply(e.matrix); // repère monde de repos de l'embout
    const Mi = new THREE.Matrix4().copy(t.matrixWorld).multiply(e.matrix).invert(); // monde → repère actuel de l'embout
    const geo = e.geometry.clone(), pa = geo.attributes.position, q = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) {
      q.fromBufferAttribute(pa, i).applyMatrix4(Mr);
      q.applyMatrix4(q.distanceToSquared(bouts0[0]) < q.distanceToSquared(bouts0[1]) ? Ja : Jb).applyMatrix4(Mi);
      pa.setXYZ(i, q.x, q.y, q.z);
    }
    geo.computeVertexNormals();
    e.geometry.dispose();
    e.geometry = geo;
  }
  retuber(t, pts);
}

/**
 * Boyau branché (userData.branche) refait dans la pose : chaque prise et chaque point de passage suit son corps, puis le
 * boyau est retracé, sans pli. glisse : treuil avancé sous le support (autres coudes, autre chemin s'il y en a un).
 */
function refaireBranche(t, J, glisse) {
  t.updateMatrixWorld(true);
  const b = { ...t.userData.branche, ...((glisse && t.userData.branche.glisse) || {}) };
  const inv = new THREE.Matrix4().copy(t.matrixWorld).invert();
  const M = (c) => inv.clone().multiply(J.get(c || 'Traineau') || new THREE.Matrix4());
  const bout = (q) => ({ ...q, p: new THREE.Vector3(...q.p).applyMatrix4(M(q.corps)), d: new THREE.Vector3(...q.d).transformDirection(M(q.corps)), vers: q.vers ? new THREE.Vector3(...q.vers).transformDirection(M(q.corps)) : null });
  const via = b.via.map(([x, y, z, c]) => new THREE.Vector3(x, y, z).applyMatrix4(M(c)));
  const n = boyauBranche(bout(b.A), bout(b.B), b.r, { via, long: b.long, mat: b.mat, matRaccord: b.matRaccord, radial: b.radial });
  t.geometry.dispose(); t.geometry = n.geometry;
  const e = t.children.find((c) => c.userData.isTubeEnds);
  if (e) { e.geometry.dispose(); e.geometry = n.children[0].geometry; }
}

/**
 * Câble du treuil dans la pose : guide-câble du treuil (sur le traîneau, avancé de dx s'il est glissé) → dessous du réa bas, par l'arrière
 * des deux réas → par-dessus le réa haut → rouleau du guide de tiges, comme drill.js (wirePath) mais avec les centres
 * des réas et du rouleau posés (mât basculé, rallonge sortie).
 */
function refaireCable(c, J, rallonge, dx = 0) {
  const Jm = J.get('Mat'), Jb = J.get('RallongeBout');
  const p2 = (M, [x, y]) => { const v = new THREE.Vector3(x, y, 0).applyMatrix4(M); return [v.x, v.y]; };
  // Treuil glissé vers l'avant sous le support (treuilAvance, rig.js) : le guide-câble avance avec lui.
  const r = MECA.sheaveR, W = { ...MECA.winch, x: MECA.winch.x + dx };
  const L = p2(Jb, MECA.sheaves[0]), H = p2(Jb, MECA.sheaves[1]), R = p2(Jm, MECA.roller);
  const g = cableGuide(W.capot, [L[0] - W.x, L[1] - W.y], r, -1);
  const off = ([x, y]) => [x + W.x, y + W.y];
  const t2 = tangente(L, r, -1, H, r, -1);
  const t3 = tangente(H, r, -1, R, RR, -1);
  // Bout : comme au repos, à droite du rouleau et un doigt plus bas (repère du mât).
  const tip = p2(Jm, [MECA.roller[0] + RR, MECA.roller[1] - 0.018]);
  const bord = p2(Jm, [MECA.roller[0] + RR, MECA.roller[1]]);
  const poly = [
    ...g.pts.map(off),
    ...arcPts(L, r, off(g.q), t2.p, -1),
    ...arcPts(H, r, t2.q, t3.p, -1),
    ...arcPts(R, RR, t3.q, bord, -1, 0.006),
    tip,
  ];
  // Points distincts, rééchantillonnés à 1 cm.
  const pts = [];
  for (const [x, y] of poly) {
    const q = new THREE.Vector3(x, y, 0);
    if (!pts.length || pts[pts.length - 1].distanceTo(q) > 0.002) pts.push(q);
  }
  const fine = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const n = Math.max(1, Math.ceil(pts[i].distanceTo(pts[i + 1]) / 0.01));
    for (let k = 0; k < n; k++) fine.push(pts[i].clone().lerp(pts[i + 1], k / n));
  }
  fine.push(pts[pts.length - 1]);
  const { radius, radialSegments } = c.geometry.parameters;
  const inv = new THREE.Matrix4().copy(c.matrixWorld).invert();
  const courbe = new THREE.CatmullRomCurve3(fine.map((p) => p.applyMatrix4(inv)), false, 'catmullrom', 0.5);
  c.geometry.dispose();
  c.geometry = new THREE.TubeGeometry(courbe, fine.length, radius, radialSegments, false);
  void rallonge;
}

export { DEG };
