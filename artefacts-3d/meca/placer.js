// Pose les mécanismes animés dans la foreuse, à la place de la vraie pièce qui contient chacun (places.js).
import * as THREE from 'three';
import { PLACES, FORAGE } from './places.js';

/** Nom de la foreuse dans les tables : la sienne, ou celle de son modèle. */
export const table = (fiche) => (PLACES[fiche.id] ? fiche.id : fiche.base);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Ce que le schéma isolé ajoute autour du mécanisme : dans la foreuse, la vraie machine le remplace.
const DECOR = /^(Glissière|Table et |Chariot|Train de tiges|Ancrage|Sol$|Patin$|Châssis|Brin de câble|Tige de forage|Socle|Bâti$|Chaîne de chenille|Tuiles|Roue$|Tiges?$)/;
// Parties qui donnent l'échelle et le centre, quand le schéma porte des accessoires à côté.
const CLE = [[/^Treuil|^Palan/, /^Tambour/], [/vérin.*valve|patte.*valve|stabilisat.*valve/i, /et valve/], [/^Émerillon|^Joint tournant/, /^(Corps|Broche)/], [/^(Mandrin|Serre)/, /^(?!Tige|Train)/], [/^Tête/, /^(?!Passage)/], [/^Pivot|^Actionneur du|^Manipul/, /^(Corps|Piston)/], [/^Direction/, /^Vérins/], [/^Porte-tige/, /^(Corps|Mors)/], [/^Distributeur/, /^(Bloc|Tiroir)/], [/^Soupape/, /^Corps/], [/^Accumulateur/, /^Corps/], [/^Filtre/, /^(Tête du|Bol)/], [/^Pompe à (pistons|engrenages)/, /^(Carter|Barillet)/], [/^Moteur (orbital|à axe)/, /corps|carter/i], [/^Entraînement|^Réducteur|^Frein/, /./]];

/** Pièces d'un chemin de repères ; passe à travers les groupes qui enveloppent un sous-assemblage. */
export function trouver(root, chemin) {
  let ici = [root];
  for (const ref of String(chemin).split('>')) {
    const suite = [];
    if (ref[0] === '@') for (const n of ici) { const o = n.getObjectByName(ref.slice(1)); if (o) suite.push(o); } // objet nommé
    else for (const n of ici) {
      const noeuds = n.userData.parts ? [n] : [];
      if (!noeuds.length) (function descendre(o) { for (const e of o.children) e.userData.parts ? noeuds.push(e) : descendre(e); })(n);
      for (const q of noeuds) for (const p of q.userData.parts) if (p.userData.partRef === ref) suite.push(p);
    }
    if (!suite.length) return [];
    ici = suite;
  }
  return ici;
}

/** Points des maillages, au plus quelques milliers par pièce : assez pour ses dimensions selon n'importe quel axe. */
function points(objets) {
  const pts = [], v = V(), m = new THREE.Matrix4();
  for (const objet of objets) objet.traverse((o) => {
    if (!o.isMesh || o.userData.isEdges) return;
    const p = o.geometry.attributes.position, pas = Math.max(1, Math.floor(p.count / 400));
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
      for (let i = 0; i < p.count; i += pas) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(m).clone());
    }
  });
  return pts;
}
const milieu = (objets) => { const b = new THREE.Box3(); for (const o of objets) b.expandByObject(o); return b.getCenter(V()); };
/** Étendue [min, max] des points selon les trois axes d'une base. */
const etendue = (pts, axes) => axes.map((a) => { let min = Infinity, max = -Infinity; for (const p of pts) { const d = p.dot(a); if (d < min) min = d; if (d > max) max = d; } return [min, max]; });

/** Grand axe d'une pièce (puissance itérée sur la covariance), tourné vers le haut. */
function long(pts) {
  const c = V(); for (const p of pts) c.add(p); c.divideScalar(pts.length || 1);
  let d = V(0.1, 1, 0.1).normalize();
  for (let n = 0; n < 30; n++) { const s = V(); for (const p of pts) { const q = p.clone().sub(c); s.addScaledVector(q, q.dot(d)); } if (s.lengthSq() < 1e-12) break; d = s.normalize(); }
  return d.y < 0 ? d.negate() : d;
}

/** Mécanismes de la foreuse (id de places.js) qui ont une place, avec les vraies pièces trouvées dans ce modèle ; tete : premier repère absent de cette vue. */
export function ancrages(root, id, liste, tete = null) {
  const sorties = [];
  for (const m of liste) {
    const pose = PLACES[id]?.[m[0]];
    if (!pose) continue;
    const objets = [].concat(pose.p).flatMap((c) => (tete == null ? trouver(root, c) : c.startsWith(`${tete}>`) ? trouver(root, c.slice(tete.length + 1)) : []));
    if (objets.length) sorties.push({ meca: m, pose, objets });
  }
  return sorties;
}

/** Position, orientation et échelle d'un mécanisme : { position, quaternion, scale } et direction de sa caméra. */
function situer(root, id, pose, nom, objets, meca) {
  const pts = points(objets), c = milieu(objets), h = V(0, 1, 0);
  const forage = () => {
    const [g, a, b] = FORAGE[id].map((q) => trouver(root, q)); // les deux bouts donnent le sens, le vérin d'avance la direction
    const d = g.length ? long(points(g.slice(0, 1))) : V(1);
    return a.length && b.length && milieu(b).sub(milieu(a)).dot(d) < 0 ? d.negate() : d;
  };
  const f = () => { const d = forage(), g = [V(1), h].find((e) => Math.abs(d.dot(e)) > 0.995); return g ? g.clone().multiplyScalar(Math.sign(d.dot(g))) : d; };
  const dir = (q) => {
    if (Array.isArray(q)) { const [a, b] = q.map((e) => trouver(root, e)); return a.length && b.length ? milieu(b).sub(milieu(a)).normalize() : V(1); }
    const s = q[0] === '-' ? -1 : 1, n = q.replace('-', '');
    if (n === 'f') return f().multiplyScalar(s);
    if (n === 'long') return long(pts);
    if (n === 'grand') { const [a, b, e] = etendue(pts, [V(1), h, V(0, 0, 1)]).map(([u, v]) => v - u), l = long(pts); return b > Math.max(a, e) ? l : l.setY(0).normalize(); } // grand axe, à plat quand la pièce est couchée
    if (n === 'dehors') return V(0, 0, Math.sign(c.z) || 1);
    return { x: V(1), y: V(0, 1), z: V(0, 0, 1) }[n].multiplyScalar(s);
  };
  const axe = pose.axe ? trouver(root, pose.axe) : [], centreAxe = axe.length ? milieu(axe) : c;
  let X, Y;
  if (pose.y === 'long') { Y = dir('long'); X = V(1).addScaledVector(Y, -Y.x); if (X.lengthSq() < 0.05) X = V(0, 0, 1).addScaledVector(Y, -Y.z); X.normalize(); } else {
    X = dir(pose.x); // une ligne d'arbre à peine penchée est droite
    const net = [V(1), h, V(0, 0, 1)].find((e) => Math.abs(X.dot(e)) > 0.97); if (net && pose.x !== 'f' && pose.x !== '-f') X = net.clone().multiplyScalar(Math.sign(X.dot(net)));
    Y = pose.y === 'corps' ? c.clone().sub(centreAxe) : h.clone();
    Y.addScaledVector(X, -Y.dot(X));
    if (Y.length() < 0.02) { Y = V(-1).addScaledVector(X, X.x); if (Y.lengthSq() < 0.05) Y = V(0, 0, 1); }
    Y.normalize();
  }
  const Z = X.clone().cross(Y), axes = [X, Y, Z], E = etendue(pts, axes);
  const cle = CLE.find(([n]) => n.test(nom))?.[1], pieces = meca.userData.parts.filter((p) => !cle || cle.test(p.userData.partRef));
  meca.updateMatrixWorld(true);
  const B = new THREE.Box3(); for (const p of pieces.length ? pieces : meca.userData.parts) B.expandByObject(p);
  const avance = /^Vérin d'avance/.test(nom), milY = avance && B.getCenter(V()).y;
  if (avance) { B.min.x = -1.31; B.max.x = 1.31; B.min.y = -0.4; B.max.y = 0.2; B.min.z = -0.3; B.max.z = 0.3; } // toute la course, pas la place du fût à cet instant
  const mil = B.getCenter(V()); if (avance) { mil.y = milY; mil.z = 0; }
  const dim = B.getSize(V()), t = E.map(([a, b]) => b - a);
  if (axe.length) { mil.y = mil.z = 0; const r = Math.max(...[1, 2].flatMap((i) => E[i].map((e) => Math.abs(e - centreAxe.dot(axes[i]))))), rm = Math.max(B.max.y, -B.min.y, B.max.z, -B.min.z); dim.y = dim.z = rm; t[1] = t[2] = r; }
  const s = pose.y === 'long' ? Math.min(t[1] / dim.y, pose.max || 9) : pose.L ? pose.L / dim.x : Math.min(t[0] / dim.x, Math.max(t[1], t[2]) / Math.max(dim.y, dim.z)) * (pose.k || 1);
  // Un vérin d'avance garde la longueur ET le diamètre du vrai : droit le long de X, il se grossit sans se fausser.
  const gros = avance ? Math.min(Math.max(Math.min(t[1], t[2]) * 0.8 / 0.13, s), 2.4) : s;
  const o = E.map(([a, b], i) => (axe.length && i ? centreAxe.dot(axes[i]) : (a + b) / 2) + (pose.dec?.[i] || 0));
  if (pose.haut) o[1] = E[1][1] + pose.haut;
  const position = V(); axes.forEach((a, i) => position.addScaledVector(a, o[i] - mil.getComponent(i) * (i ? gros : s)));
  return { position, quaternion: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)), scale: V(s, gros, gros), sommet: E[1][1], centre: c };
}

/** Machine transparente, dessinée avec les pièces opaques et avant les mécanismes, pour ne jamais les voiler : la tôle vue de face s'efface, ses arêtes et ses rondeurs restent, pour qu'on reconnaisse la foreuse. */
export const RAYONS = new THREE.MeshBasicMaterial({ color: 0x1b2733, blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: false, toneMapped: false });
RAYONS.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOeil;').replace('#include <project_vertex>', '#include <project_vertex>\nvOeil = mvPosition.xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOeil;').replace('#include <opaque_fragment>', `
    float face = abs(dot(normalize(cross(dFdx(vOeil), dFdy(vOeil))), normalize(vOeil)));
    diffuseColor.a = 0.035 + 0.3 * pow(1.0 - face, 3.0);
    #include <opaque_fragment>`);
};
const TRAIT = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
/**
 * Ajoute au modèle de la foreuse tous ses mécanismes, chacun à sa place, sous son nom comme repère.
 * ancres : ancrages déjà trouvés, [{ meca, pose, objets }] ; sinon ceux de la table.
 * monter(meca, garder) construit un mécanisme (page.js). Rend [{ meca, pose, racines, traits, objets, regard, suite }].
 */
export function placerMecanismes(model, id, liste, monter, ancres = null) {
  const { root } = model, poses = [], places = [];
  root.traverse((o) => { if (o.isMesh) o.renderOrder = 1; });
  root.updateMatrixWorld(true);
  for (const { meca, pose, objets } of ancres || ancrages(root, id, liste)) {
    const groupes = pose.ensemble || pose.haut ? [objets] : pose.un ? [[objets[0]]] : objets.map((o) => [o]), racines = [], suite = [], traits = [];
    let regard = null, seul = null;
    for (const g of groupes) {
      const m = monter(meca, (n) => !DECOR.test(n) || n === meca[0]), r = m.model.root, s = situer(root, id, pose, meca[0], g, r);
      r.position.copy(s.position); r.quaternion.copy(s.quaternion); r.scale.copy(s.scale);
      Object.assign(r.userData, { partRef: meca[0], basePos: r.position.clone(), explode: V(), noLabel: true, mecanisme: true });
      r.updateMatrixWorld(true);
      r.traverse((o) => { o.renderOrder = 2; });
      if (pose.haut) { // trait qui relie le schéma à sa pièce
        const bas = new THREE.Box3().setFromObject(r).min.y, H = Math.max(0.02, bas - s.sommet), t = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, H, 8), TRAIT);
        t.position.set(s.centre.x, s.sommet + H / 2, s.centre.z); traits.push(t); places.push(t);
      }
      regard ||= V(...(m.model.view.dir || [0.45, 0.5, 1])).normalize().applyQuaternion(s.quaternion); seul ||= r;
      racines.push(r); suite.push(...m.suite); places.push(r);
    }
    poses.push({ meca, pose, racines, traits, objets, regard, suite });
  }
  for (const r of places) { root.add(r); if (r.userData.partRef) { root.userData.parts.push(r); model.refs.set(r.userData.partRef, [...(model.refs.get(r.userData.partRef) || []), r]); } }
  return poses;
}
