// Mouvement de la foreuse : la tête avance et recule le long du mât ; les boyaux attachés à elle suivent en se pliant.
import * as THREE from 'three';
import { abscisse } from './systemes.js';

/**
 * mobiles : objets qui suivent la tête ; mat : objets dont la grande longueur donne la direction ;
 * vers : objets du pied du mât, vers le trou ; course : [recul, avance] en mètres. Rend { regler(t) } (0 au repos, une course en 12 s), ou null si rien ne bouge.
 * fixes : autres pièces dont les boyaux, sans étiquette, sont accrochés à la tête ; embouts : pièces dont seuls les raccords (moins de 45 cm) suivent.
 */
export function mouvement(root, { mobiles, mat, vers, course, fixes = [], embouts = [] }) {
  if (!mobiles.length || !mat.length) return null;
  root.updateMatrixWorld(true);
  const axe = grandAxe(mat), centre = (l) => l.reduce((b, o) => b.expandByObject(o), new THREE.Box3()).getCenter(new THREE.Vector3());
  if (vers.length && centre(vers).sub(centre(mobiles)).dot(axe) < 0) axe.negate();
  const amplitude = course[0] + course[1], depart = Math.acos(1 - (2 * course[0]) / amplitude), D = new THREE.Vector3(), dedans = (o) => { for (let a = o; a; a = a.parent) if (mobiles.includes(a)) return true; return false; };
  // Sommets des pièces mobiles, rangés dans des cases de 5 cm : un bout de boyau les touche s'il tombe dans une case voisine.
  const C = 0.05, cases = new Set(), nom = (x, y, z) => `${x},${y},${z}`, w = new THREE.Vector3();
  for (const m of mobiles) m.traverse((o) => { if (!o.isMesh || o.userData.isEdges || o.isInstancedMesh) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { w.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); cases.add(nom(Math.floor(w.x / C), Math.floor(w.y / C), Math.floor(w.z / C))); } });
  const touche = (p, r = 1) => { const [x, y, z] = [Math.floor(p.x / C), Math.floor(p.y / C), Math.floor(p.z / C)]; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (cases.has(nom(x + i, y + j, z + k))) return true; return false; };
  const base = mobiles.map((o) => ({ o, p: o.position.clone(), inv: new THREE.Matrix3().setFromMatrix4(o.parent.matrixWorld.clone().invert()) }));
  const boyaux = [], suivis = [], candidats = [], autres = new Set(fixes), menus = new Set(embouts);
  root.traverse((o) => { if (o.userData.circuit) for (let a = o.parent; a && a !== root; a = a.parent) { if (a.userData.isAssembly) break; if (a.userData.partRef) { menus.add(a); break; } } });
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.isEdges || dedans(o)) return;
    // boyau étiqueté, ou pièce sans repère posée à même un assemblage (boyaux et raccords des machines réelles)
    let libre = true;
    for (let a = o; a; a = a.parent) {
      if (a.userData.circuit || a.userData.points || autres.has(a) || (libre && a.userData.isAssembly)) { candidats.push(o); return; }
      if (menus.has(a)) { o.userData.menu = true; candidats.push(o); return; }
      if (a.userData.partRef) libre = false;
      if (a === root) return;
    }
  });
  const jeu = (o) => { let e = boyaux.find((b) => b.o === o); if (!e) { o.geometry = o.geometry.clone(); /* un même raccord sert à plusieurs endroits */ const P = o.geometry.attributes.position; e = { o, P, orig: P.array.slice(), k: new Float32Array(P.count), inv: new THREE.Matrix3().setFromMatrix4(o.matrixWorld.clone().invert()) }; boyaux.push(e); o.frustumCulled = false; } return e; };
  const longs = [], petits = [];
  for (const o of candidats) {
    const { uv, morceaux } = abscisse(o), P = o.geometry.attributes.position, pt = (i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
    for (const q of morceaux) if (!o.userData.menu || q.L < 0.45) (q.L < 0.25 || o.userData.menu ? petits : longs).push({ o, q, uv, A: pt(q.a), B: pt(q.b) });
  }
  // De proche en proche : un embout ou un collier suit la pièce ou le bout de boyau qu'il touche, un boyau suit l'embout mobile à son bout.
  const pres = (p) => suivis.some((s) => s.distanceTo(p) < 0.09);
  for (let tour = 0, neuf = true; neuf && tour < 6; tour++) {
    neuf = false;
    for (const e of longs) {
      const a = e.a || touche(e.A) || pres(e.A), b = e.b || touche(e.B) || pres(e.B);
      if (a && !e.a) { e.a = neuf = true; suivis.push(e.A); }
      if (b && !e.b) { e.b = neuf = true; suivis.push(e.B); }
    }
    for (const e of petits) {
      if (e.a) continue;
      const c = e.A.clone().add(e.B).multiplyScalar(0.5);
      if (touche(c) || pres(c) || pres(e.A) || pres(e.B)) { e.a = e.b = neuf = true; suivis.push(e.A, e.B); }
    }
  }
  for (const { o, q, uv, a, b } of [...longs, ...petits]) {
    if (!a && !b) continue;
    const { k } = jeu(o);
    for (const i of q.sommets) { if (a && b) { k[i] = 1; continue; } const s = Math.min(1, Math.max(0, uv[2 * i] / q.L)), t = a ? 1 - s : s; k[i] = t * t * (3 - 2 * t); }
  }
  const v = new THREE.Vector3();
  return { boyaux: boyaux.length, mobiles, regler(t) {
    D.copy(axe).multiplyScalar(t ? amplitude * (0.5 - 0.5 * Math.cos(depart + t * 0.52)) - course[0] : 0);
    for (const { o, p, inv } of base) o.position.copy(p).add(v.copy(D).applyMatrix3(inv));
    for (const { P, orig, k, inv } of boyaux) { v.copy(D).applyMatrix3(inv); const A = P.array; for (let i = 0; i < k.length; i++) { A[3 * i] = orig[3 * i] + v.x * k[i]; A[3 * i + 1] = orig[3 * i + 1] + v.y * k[i]; A[3 * i + 2] = orig[3 * i + 2] + v.z * k[i]; } P.needsUpdate = true; }
  } };
}
/** Direction de plus grande étendue d'un groupe d'objets (axe principal de ses sommets). */
function grandAxe(objets) {
  const pts = [], v = new THREE.Vector3();
  for (const o of objets) o.traverse((q) => { if (!q.isMesh || q.isInstancedMesh || q.userData.isEdges) return; const P = q.geometry.attributes.position, n = Math.max(1, Math.floor(P.count / 300)); for (let i = 0; i < P.count; i += n) pts.push(v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld).clone()); });
  const c = new THREE.Vector3(); for (const p of pts) c.add(p); c.multiplyScalar(1 / pts.length);
  const a = new THREE.Vector3(1, 0.9, 0.1).normalize(), b = new THREE.Vector3();
  for (let k = 0; k < 60; k++) { b.set(0, 0, 0); for (const p of pts) { v.copy(p).sub(c); b.addScaledVector(v, v.dot(a)); } a.copy(b).normalize(); }
  return a;
}
