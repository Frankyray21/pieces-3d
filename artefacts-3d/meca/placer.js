// Pose les mécanismes animés dans la foreuse, à la place de la vraie pièce qui contient chacun (places.js).
import * as THREE from 'three';
import { PLACES, FORAGE } from './places.js';

/** Nom de la foreuse dans les tables : la sienne, ou celle de son modèle. */
export const table = (fiche) => (PLACES[fiche.id] ? fiche.id : fiche.base);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Ce que le schéma isolé ajoute autour du mécanisme : dans la foreuse, la vraie machine le remplace.
const DECOR = /^(Glissière|Table et |Chariot|Train de tiges|Ancrage|Sol$|Patin$|Châssis|Brin de câble|Tige de forage|Socle|Bâti$|Chaîne de chenille|Roue folle|Tuiles|Roue$|Tiges?$)/;
// Parties qui donnent l'échelle et le centre, quand le schéma porte des accessoires à côté.
const CLE = [[/^Treuil|^Palan/, /^Tambour/], [/vérin.*valve|patte.*valve|stabilisat.*valve/i, /et valve/], [/^Émerillon|^Joint tournant/, /^(Corps|Broche)/], [/^(Mandrin|Serre)/, /^(?!Tige|Train)/], [/^Tête/, /^(?!Passage)/], [/^Pivot|^Actionneur du|^Manipul/, /^(Corps|Piston)/], [/^Direction/, /^Vérins/], [/^Porte-tige/, /^(Corps|Mors)/], [/^Distributeur/, /^(Bloc|Tiroir)/], [/^Soupape/, /^Corps/], [/^Accumulateur/, /^(Corps|Valve|Ligne)/], [/^Filtre/, /^(Tête du|Bol)/], [/^Pompe à (pistons|engrenages)/, /^(Carter|Barillet)/], [/^Moteur (orbital|à axe)/, /corps|carter/i], [/^Entraînement|^Réducteur|^Frein/, /./]];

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
/** Boîte d'un mécanisme sans ses boyaux ni ses grains de fluide, qui dépassent de la vraie pièce. */
function boiteDe(parts) {
  const b = new THREE.Box3(); let vide = true;
  const visite = (o) => { if (o.userData.horsTaille || o.userData.flux) return; if (o.isMesh) { o.geometry.computeBoundingBox(); if (o.isInstancedMesh) o.computeBoundingBox(); b.union((o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox).clone().applyMatrix4(o.matrixWorld)); vide = false; } o.children.forEach(visite); };
  parts.forEach(visite); if (vide) for (const p of parts) b.expandByObject(p);
  return b;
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
/** Vérin à deux œillets : son axe va d'un œillet à l'autre, mesuré sur son plus grand maillage ; { d, m, pts }. */
function entreOeillets(objets) {
  let pts = [], taille = 0;
  for (const o of objets) o.traverse((e) => { if (!e.isMesh || e.userData.isEdges) return; const n = new THREE.Box3().setFromObject(e).getSize(V()).length(); if (n > taille) { taille = n; pts = points([e]); } });
  const p = long(pts), l = pts.map((q) => q.dot(p)), a = Math.min(...l), b = Math.max(...l), h = 0.07 * (b - a);
  const bout = (test) => new THREE.Box3().setFromPoints(pts.filter((_, i) => test(l[i]))).getCenter(V()), bas = bout((v) => v < a + h), haut = bout((v) => v > b - h);
  const d = haut.clone().sub(bas).normalize(), m = haut.add(bas).multiplyScalar(0.5), rayon = (q) => { const v = q.clone().sub(m); return v.addScaledVector(d, -v.dot(d)).length(); };
  pts = points(objets).filter((q) => rayon(q) < 0.075); // la tige et le fût, même en deux maillages, sans les supports
  const haute = pts.map((q) => q.dot(d)), c = (Math.min(...haute) + Math.max(...haute)) / 2, gros = (test) => { const g = pts.filter((_, i) => test(haute[i] - c)).map(rayon).sort((u, v) => u - v); return g[Math.floor(g.length * 0.6)] || 0; };
  if (gros((v) => v < 0) > gros((v) => v > 0) * 1.1) d.negate(); // le fût est en bas : la tige sort vers le haut, comme sur la vraie machine
  return { d, m, pts };
}
/** Points du seul vérin, sans la valve, les supports ni les raccords de côté : on garde à chaque tour les plus proches de l'axe. */
function futDe(pts) {
  const mediane = (l) => l.sort((u, v) => u - v)[l.length >> 1]; let garde = pts;
  for (let n = 0; n < 6; n++) {
    const d = long(garde), u = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), w = d.clone().cross(u), a = mediane(garde.map((p) => p.dot(u))), b = mediane(garde.map((p) => p.dot(w)));
    const ecart = (p) => Math.hypot(p.dot(u) - a, p.dot(w) - b), limite = garde.map(ecart).sort((x, y) => x - y)[Math.floor(garde.length * 0.85)];
    garde = pts.filter((p) => ecart(p) <= limite);
  }
  return garde;
}

/** Mécanismes de la foreuse (id de places.js) qui ont une place, avec les vraies pièces trouvées dans ce modèle ; tete : premier repère absent de cette vue. */
export function ancrages(root, id, liste, tete = null) {
  const sorties = [];
  for (const m of liste) {
    const pose = PLACES[id]?.[m[0]];
    if (!pose) continue;
    const cherche = (p) => [].concat(p).flatMap((c) => (tete == null ? trouver(root, c) : c.startsWith(`${tete}>`) ? trouver(root, c.slice(tete.length + 1)) : []));
    const objets = cherche(pose.p), autres = (pose.morceaux || []).flatMap((q) => cherche(q.p)); // chaque morceau a sa propre vraie pièce
    if (objets.length) sorties.push({ meca: m, pose, objets, autres });
  }
  return sorties;
}

/** Position, orientation et échelle d'un mécanisme : { position, quaternion, scale } et direction de sa caméra. */
function situer(root, id, pose, nom, objets, meca) {
  const oeils = pose.oeils && entreOeillets(objets), tous = oeils ? oeils.pts : points(objets), pts = pose.patte && !oeils ? futDe(tous) : tous, c = milieu(objets), h = V(0, 1, 0);
  const forage = () => {
    const [g, a, b] = FORAGE[id].map((q) => trouver(root, q)); // les deux bouts donnent le sens, le vérin d'avance la direction
    const d = g.length ? long(points(g.slice(0, 1))) : V(1);
    return a.length && b.length && milieu(b).sub(milieu(a)).dot(d) < 0 ? d.negate() : d;
  };
  const f = () => { if (!FORAGE[id]) return V(1); const d = forage(), g = [V(1), h].find((e) => Math.abs(d.dot(e)) > 0.995); return g ? g.clone().multiplyScalar(Math.sign(d.dot(g))) : d; };
  const dir = (q) => {
    if (Array.isArray(q)) { const [a, b] = q.map((e) => trouver(root, e)); return a.length && b.length ? milieu(b).sub(milieu(a)).normalize() : V(1); }
    const s = q[0] === '-' ? -1 : 1, n = q.replace('-', '');
    if (n === 'f') return f().multiplyScalar(s);
    if (n === 'long') return oeils ? oeils.d.clone() : long(pts);
    if (n === 'grand') { const [a, b, e] = etendue(pts, [V(1), h, V(0, 0, 1)]).map(([u, v]) => v - u), l = long(pts); return b > Math.max(a, e) ? l : l.setY(0).normalize(); } // grand axe, à plat quand la pièce est couchée
    if (n === 'dehors') return V(0, 0, Math.sign(c.z) || 1);
    return { x: V(1), y: V(0, 1), z: V(0, 0, 1) }[n].multiplyScalar(s);
  };
  const axe = pose.axe ? trouver(root, pose.axe) : [], centreAxe = axe.length ? milieu(axe) : c;
  // Deux axes parallèles (broche et moteur, tambour et vis) : l'écart réel donne l'échelle, sa direction tourne le mécanisme.
  const voisin = pose.ech ? pose.ech.map((q) => trouver(root, q)) : [], pignon = pose.ech && meca.userData.parts.find((p) => /^Pignon|^Vis à filets/.test(p.userData.partRef))?.children[0].position;
  const entraxe = pignon && voisin.every((l) => l.length) ? { C: Math.hypot(pignon.y, pignon.z), u: [pignon.y, pignon.z] } : null;
  let X, Y;
  if (pose.axes) [X, Y] = pose.axes.map((a) => (Array.isArray(a) ? V(...a) : a)); else if (pose.x === 'vers') { // arbre tourné vers le boîtier
    X = pose.axes0[0].clone(); if (X.dot(pose.centre0.clone().sub(c)) < 0) X.negate(); Y = pose.axes0[1].clone();
  } else if (pose.y === 'long') { Y = dir('long'); X = V(1).addScaledVector(Y, -Y.x); if (X.lengthSq() < 0.05) X = V(0, 0, 1).addScaledVector(Y, -Y.z); X.normalize(); } else {
    X = dir(pose.x); // une ligne d'arbre à peine penchée est droite
    const net = [V(1), h, V(0, 0, 1)].find((e) => Math.abs(X.dot(e)) > 0.97); if (net && pose.x !== 'f' && pose.x !== '-f') X = net.clone().multiplyScalar(Math.sign(X.dot(net)));
    Y = pose.y === 'corps' ? c.clone().sub(centreAxe) : h.clone();
    Y.addScaledVector(X, -Y.dot(X));
    if (Y.length() < 0.02) { Y = V(-1).addScaledVector(X, X.x); if (Y.lengthSq() < 0.05) Y = V(0, 0, 1); }
    Y.normalize();
  }
  if (entraxe) {
    entraxe.a = milieu(voisin[0]); const d = milieu(voisin[1].slice(0, 1)).sub(entraxe.a); d.addScaledVector(X, -d.dot(X)); entraxe.D = d.length(); d.normalize();
    const w = X.clone().cross(d), [cy, cz] = entraxe.u.map((v) => v / entraxe.C); Y = d.multiplyScalar(cy).addScaledVector(w, -cz);
  }
  const Z = X.clone().cross(Y), axes = [X, Y, Z]; let E = etendue(pts, axes);
  if (pose.tranche) { const [a, b] = E[0], [u, v] = pose.tranche.map((q) => a + q * (b - a)); E = etendue(pts.filter((p) => p.dot(X) >= u && p.dot(X) <= v), axes); E[0] = [u, v]; } // un bout seulement d'une pièce d'un seul tenant
  const cle = pose.cle || CLE.find(([n]) => n.test(nom))?.[1], pieces = meca.userData.parts.filter((p) => !cle || cle.test(p.userData.partRef));
  meca.updateMatrixWorld(true);
  const B = boiteDe(pieces.length ? pieces : meca.userData.parts);
  const avance = /^Vérin d'avance/.test(nom), milY = avance && B.getCenter(V()).y;
  if (avance) { B.min.x = -1.31; B.max.x = 1.31; B.min.y = -0.4; B.max.y = 0.2; B.min.z = -0.3; B.max.z = 0.3; } // toute la course, pas la place du fût à cet instant
  const mil = B.getCenter(V()); if (avance) { mil.y = milY; mil.z = 0; }
  const dim = B.getSize(V()), t = E.map(([a, b]) => b - a);
  if (entraxe) return poser(entraxe);
  if (pose.rond) return tourner();
  if (axe.length) { mil.y = mil.z = 0; const r = Math.max(...[1, 2].flatMap((i) => E[i].map((e) => Math.abs(e - centreAxe.dot(axes[i]))))), rm = Math.max(B.max.y, -B.min.y, B.max.z, -B.min.z); dim.y = dim.z = rm; t[1] = t[2] = r; }
  const s = avance ? t[0] / dim.x : pose.tout ? Math.min(...[0, 1, 2].map((i) => t[i] / dim.getComponent(i))) : pose.y === 'long' ? Math.min(t[1] / dim.y, pose.max || 9) : pose.L ? pose.L / dim.x : Math.min(t[0] / dim.x, Math.max(t[1], t[2]) / Math.max(dim.y, dim.z)) * (pose.k || 1);
  if (pose.patte) {
    dim.y *= 1.18; const mediane = (a) => { if (oeils) return oeils.m.dot(a); const l = pts.map((p) => p.dot(a)).sort((u, v) => u - v); return l[l.length >> 1]; };
    // vérin debout : sa hauteur suit la vraie jambe, son fût garde un diamètre plausible dedans
    const g = Math.min(Math.max(Math.min(t[0], t[2]) / 0.2, t[1] / dim.y / 2.6), (t[1] / dim.y) * 1.2), k = t[1] / dim.y;
    return { ...rendre([0, 0, 0], mil, g, k), scale: V(g, k, g), position: X.clone().multiplyScalar(mediane(X)).addScaledVector(Y, E[1][1] - B.max.y * k).addScaledVector(Z, mediane(Z)) };
  }
  // Un vérin d'avance garde la longueur ET le diamètre du vrai : droit le long de X, il se grossit sans se fausser.
  const gros = avance ? Math.min(Math.max(Math.min(t[1], t[2]) * 0.8 / 0.13, s), 2.4) : s;
  const o = E.map(([a, b], i) => (axe.length && i ? centreAxe.dot(axes[i]) : (a + b) / 2) + (pose.dec?.[i] || 0));
  if (pose.haut) o[1] = E[1][1] + pose.haut;
  return rendre(o, mil, s, gros);

  /** Le point m du mécanisme va au point o (dans les axes trouvés) ; s : échelle en long, g : en travers. */
  function rendre(o, m, s, g) {
    const position = V(); axes.forEach((a, i) => position.addScaledVector(a, o[i] - m.getComponent(i) * (i ? g : s)));
    return { position, quaternion: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)), scale: V(s, g, g), sommet: E[1][1], centre: c, axes };
  }
  /** Arbre du mécanisme sur l'arbre de la vraie pièce : longueur et diamètre suivent les siens, sans trop l'étirer. */
  function tourner() {
    const p0 = (pieces[0] || meca.userData.parts[0])?.children[0]?.position || V(), r = Math.max(B.max.y - p0.y, p0.y - B.min.y, B.max.z - p0.z, p0.z - B.min.z), sx = t[0] / dim.x, sr = Math.min(t[1], t[2]) / (2 * r), k = Math.min(sx, sr) * (pose.etire || 1.5);
    return rendre(E.map(([a, b], i) => (axe.length && i ? centreAxe.dot(axes[i]) : (a + b) / 2)), V(mil.x, p0.y, p0.z), Math.min(sx, k), Math.min(sr, k));
  }
  /** Broche sur la vraie broche, pignon sur l'axe du vrai moteur ; plan : le vrai plan de la chaîne donne l'échelle en long. */
  function poser({ C, D, a }) {
    const g = D / C, au = pose.centre ? trouver(root, pose.centre) : [], x0 = (au.length ? milieu(au) : c).dot(X), pl = pose.plan ? trouver(root, pose.plan) : [], ro = meca.userData.parts.find((p) => /^Pignon|^Roue de/.test(p.userData.partRef));
    let s = g; if (pl.length && ro) { const xr = new THREE.Box3().setFromObject(ro).getCenter(V()).x; if (Math.abs(xr) > 0.05) s = Math.min(Math.max((milieu(pl).dot(X) - x0) / xr, g * 0.5), g * 1.6); }
    return rendre([x0, a.dot(Y), a.dot(Z)], V(), s, g);
  }
}

/** Mécanisme dont chaque morceau a sa vraie pièce : moteur sur le moteur, chaque pompe sur sa pompe. Tous gardent la même animation. */
function repartir(root, id, pose, nom, g, r, options) {
  const parts = [...r.userData.parts], sous = (liste) => { const o = new THREE.Group(); o.add(...liste); o.userData.parts = liste; r.add(o); return o; }, prises = [];
  for (const q of pose.morceaux) {
    const debut = q.pompe == null ? null : `${options.pompes?.[q.pompe] ?? options.pompe ?? 'Pompe'} :`, l = parts.filter((p) => (debut ? p.userData.partRef.startsWith(debut) : q.de.test(p.userData.partRef))), objets = [].concat(q.p).flatMap((c) => trouver(root, c));
    if (l.length && objets.length) prises.push([q, l, objets]);
  }
  const reste = sous(parts.filter((p) => !prises.some(([, l]) => l.includes(p)))), s0 = situer(root, id, pose, nom, g, reste), regler = (o, s) => { o.position.copy(s.position); o.quaternion.copy(s.quaternion); o.scale.copy(s.scale); };
  regler(reste, s0);
  for (const [q, l, objets] of prises) {
    const o = sous(l); regler(o, s0); o.updateMatrixWorld(true);
    const ici = milieu([o]), choisi = q.proche ? [[...objets].sort((a, b) => milieu([a]).distanceTo(ici) - milieu([b]).distanceTo(ici))[0]] : objets;
    o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1);
    regler(o, situer(root, id, { rond: true, cle: /carter|corps/i, axes0: s0.axes, centre0: pose.centre && trouver(root, pose.centre).length ? milieu(trouver(root, pose.centre)) : s0.centre, ...(q.x ? null : { axes: s0.axes }), ...q }, nom, choisi, o));
  }
  if (pose.arbre && prises.length) { // l'arbre qui relie le moteur à ses pompes, jusqu'à la dernière
    const X = s0.axes[0], axe = milieu(prises[0][2]), deb = axe.clone().addScaledVector(X, s0.centre.clone().sub(axe).dot(X)), L = milieu(prises.at(-1)[2]).sub(deb).dot(X);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, L, 20).rotateZ(-Math.PI / 2), ACIER); b.scale.set(1, 0.018 * s0.scale.y, 0.018 * s0.scale.y); b.quaternion.copy(reste.quaternion); b.position.copy(deb).addScaledVector(X, L / 2); r.add(b);
  }
  return { ...s0, position: V(), quaternion: new THREE.Quaternion(), scale: V(1, 1, 1), regard: s0.quaternion };
}
const ACIER = new THREE.MeshStandardMaterial({ color: 0xb4b9bf, roughness: 0.32, metalness: 0.9 });
/** Huile du vrai réservoir, à son niveau habituel. */
function niveau(objets) {
  const b = new THREE.Box3(); for (const o of objets) b.expandByObject(o);
  const t = b.getSize(V()), c = b.getCenter(V()), o = new THREE.Mesh(new THREE.BoxGeometry(t.x * 0.88, t.y * 0.62, t.z * 0.88), new THREE.MeshStandardMaterial({ color: 0xd99a24, transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.2 }));
  o.position.set(c.x, b.min.y + t.y * 0.36, c.z); return o;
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
 * monter(meca, garder, place) construit un mécanisme (page.js) ; place : posé sur la foreuse, donc sans ce qui l'entoure dans la vue isolée (fonction.hors). Rend [{ meca, pose, racines, traits, objets, regard, suite }].
 */
export function placerMecanismes(model, id, liste, monter, ancres = null) {
  const { root } = model, poses = [], places = [];
  root.traverse((o) => { if (o.isMesh) o.renderOrder = 1; });
  root.updateMatrixWorld(true);
  for (const { meca, pose, objets, autres = [] } of ancres || ancrages(root, id, liste)) {
    if (pose.reseau) { // le circuit entier : la vraie cuve, les vrais boyaux et les mécanismes déjà posés
      const cuve = trouver(root, pose.reseau), r = new THREE.Group(); r.userData = { partRef: meca[0], parts: [], basePos: V(), explode: V(), noLabel: true, mecanisme: true };
      if (cuve.length) { const o = niveau(cuve); o.renderOrder = 2; r.add(o); }
      places.push(r); poses.push({ meca, pose, racines: [r], traits: [], objets, regard: V(...(model.view?.dir || [0.45, 0.5, 1])).normalize(), suite: [] });
      continue;
    }
    const groupes = pose.ensemble || pose.haut ? [objets] : pose.un ? [[objets[0]]] : objets.map((o) => [o]), racines = [], suite = [], traits = [];
    let regard = null, seul = null;
    for (const g of groupes) {
      const m = monter(meca, (n) => (!DECOR.test(n) || n === meca[0]) && !(pose.hors || meca[1].hors)?.test(n), true), r = m.model.root, s = pose.morceaux ? repartir(root, id, pose, meca[0], g, r, meca[2] || {}) : situer(root, id, pose, meca[0], g, r);
      r.position.copy(s.position); r.quaternion.copy(s.quaternion); r.scale.copy(s.scale);
      Object.assign(r.userData, { partRef: meca[0], basePos: r.position.clone(), explode: V(), noLabel: true, mecanisme: true });
      r.updateMatrixWorld(true);
      r.traverse((o) => { o.renderOrder = 2; });
      if (pose.haut) { // trait qui relie le schéma à sa pièce
        const bas = new THREE.Box3().setFromObject(r).min.y, H = Math.max(0.02, bas - s.sommet), t = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, H, 8), TRAIT);
        t.position.set(s.centre.x, s.sommet + H / 2, s.centre.z); traits.push(t); places.push(t);
      }
      r.userData.regard = V(...(m.model.view.dir || [0.45, 0.5, 1])).normalize().applyQuaternion(s.regard || s.quaternion); r.userData.axes = (s.regard || s.quaternion).clone(); // d'où sa coupe se voit
      { // centre des seules pièces posées ici : le moteur d'une boucle fermée, posé plus loin, le décalerait et la pompe passerait en verre
        const ici = r.userData.parts.filter((q) => !pose.morceaux?.some((k) => k.de?.test(q.userData.partRef))), b = new THREE.Box3();
        for (const q of ici.length ? ici : [r]) b.expandByObject(q); r.userData.centre = b.getCenter(V());
      }
      regard ||= r.userData.regard.clone(); seul ||= r;
      racines.push(r); suite.push(...m.suite); places.push(r);
    }
    poses.push({ meca, pose, racines, traits, objets: [...objets, ...autres], regard, suite });
  }
  for (const r of places) { root.add(r); if (r.userData.partRef) { root.userData.parts.push(r); model.refs.set(r.userData.partRef, [...(model.refs.get(r.userData.partRef) || []), r]); } }
  return poses;
}
