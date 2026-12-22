// Boyaux et câbles des Cubex 6200. Un trajet (boyaux-trajets.js, calculé par scripts/cordes-cubex6200.mjs) donne les
// deux orifices et la corde lourde tendue entre eux ; ici, la gaine, les raccords communs aux deux bouts (adaptateur,
// écrou, coude au besoin, douille sertie) et les protections. Un boyau pend entre ses appuis : aucune arche libre
// (demande de François).
import * as THREE from 'three';
import { KIT } from '../cubex-mri-5200/tank.js';
import { prise, raccord, gaine } from '../../refonte/_commun/raccords.js';

const { V3, aim, cyl, ring, revolve, hex, box } = KIT;

/** Presse-étoupe d'un câble de rayon r posé sur la prise q : base six-pans, chapeau, joint. Le câble part de p selon d. */
export function presseEtoupe(q, r) {
  const B = KIT.bag(), P = V3(q.p), D = V3(q.d).normalize(), at = (s) => P.clone().addScaledVector(D, s * r);
  B.add('black', aim(hex(3.5 * r, 0.9 * r), at(0.45), D));
  B.add('black', aim(revolve([[0, 0], [1.6 * r, 0], [1.6 * r, 1.4 * r], [1.45 * r, 2 * r, true], [1.12 * r, 2.4 * r], [0, 2.4 * r]], 14), at(0.9), D));
  B.add('black', aim(hex(3.3 * r, 0.8 * r), at(1.7), D));
  return { objet: B.group(), p: at(2.6), d: D };
}

/** Tube lisse d'aspiration : boyau enfilé sur le bout d'un coude d'acier (recouvrement de 1,7 r) et serré par deux
 *  colliers à vis (photos de la 2819). q.p = bout du tube. */
function enfile(q, r) {
  const B = KIT.bag(), P = V3(q.p), D = V3(q.d).normalize(), at = (s) => P.clone().addScaledVector(D, s * r);
  const cote = Math.abs(D.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3().crossVectors(D, new THREE.Vector3(0, 1, 0)).normalize();
  for (const s of [-1.35, -0.55]) {
    B.add('steel', aim(ring(r + 0.0028, r - 0.001, 0.012, 28), at(s), D));
    B.add('steel', aim(box(0.022, 0.014, 0.018, 0.002), at(s).addScaledVector(cote, r + 0.008), D));
    B.add('steel', aim(hex(0.009, 0.03), at(s).addScaledVector(cote, r + 0.012), new THREE.Vector3().crossVectors(D, cote)));
  }
  return { objet: B.group(), p: at(-1.7), d: D };
}

/** Coude lisse d'acier vissé dans une bague du réservoir : q la bague, vers la sortie, nez = longueur droite avant le cintre.
 *  Rend { objet, p, d } : p est le bout du tube. */
export function coudeLisse(q, vers, rt, { nez = 0.02, R = 1.6 * rt, bout = 2.6 * rt } = {}) {
  const B = KIT.bag(), P = V3(q.p), D = V3(q.d).normalize(), W = V3(vers).normalize(), pts = [P.clone().addScaledVector(D, -0.004)];
  const c = P.clone().addScaledVector(D, nez);
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; pts.push(c.clone().addScaledVector(D, Math.sin(a) * R).addScaledVector(W, (1 - Math.cos(a)) * R)); }
  const p = pts.at(-1).clone().addScaledVector(W, bout); pts.push(p.clone());
  B.add('steel', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 26, rt, 20, false));
  B.add('steel', aim(hex(2.7 * rt, 0.5 * rt), P.clone().addScaledVector(D, 0.25 * rt), D));
  return { objet: B.group(), p, d: W };
}

/** Bout d'un trajet : { p, d, vers, coude, adapt, genre } → pièce de raccord et départ du boyau. */
export function bout(q, r, mat = 'zinc') {
  if (q.genre === 'libre') return { objet: new THREE.Group(), p: V3(q.p), d: V3(q.d).normalize() }; // bout au sol, fermé par le modèle
  if (q.genre === 'cable') return presseEtoupe(q, r);
  if (q.genre === 'enfile') return enfile(q, r);
  return raccord(prise(q.p, q.d), r, { vers: q.vers || null, coude: q.coude ?? null, adapt: q.adapt !== false, mat });
}

/**
 * Pose un boyau ou un câble de trajet connu. t : { nom, r, a, b, p: [points] } ; cover : matière de la gaine ;
 * fit : matière des raccords.
 */
export function boyau(B, t, { cover = 'hose', fit = 'zinc' } = {}) {
  for (const q of [t.a, t.b]) if (q && q.genre !== 'libre') B.add(null, bout(q, t.r, fit).objet);
  const m = gaine(t.p, t.r, 'hose');
  B.soft(cover, m.geometry);
}

/** Collier de faisceau : bande d'acier serrée autour de n boyaux (centre c, axe d, rayon R), vis sur le côté. */
export function collier(B, c, d, R, { large = 0.02, mat = 'steel' } = {}) {
  const D = V3(d).normalize(), P = V3(c), cote = new THREE.Vector3().crossVectors(D, Math.abs(D.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  B.add(mat, aim(ring(R + 0.002, R, large, 24), P, D));
  B.add(mat, aim(box(0.012, large, 0.014, 0.001), P.clone().addScaledVector(cote, R + 0.007), D));
}

/** Attache en P d'un câble ou d'un boyau contre une face : centre p, sens d, normale n de la face, rayon r. */
export function attache(B, { p, d, n }, r) {
  const P = V3(p), D = V3(d).normalize(), N = V3(n).normalize(), W = new THREE.Vector3().crossVectors(N, D).normalize(), l = 0.016;
  B.add('steel', aim(ring(r + 0.0018, r, l, 18), P, D));
  const m = new THREE.Matrix4().makeBasis(D, W, N), q = P.clone().addScaledVector(N, -r - 0.0009).addScaledVector(W, r + 0.012);
  B.add('steel', box(l, 2 * r + 0.026, 0.0018, 0.0005).applyMatrix4(m.clone().setPosition(q.clone().addScaledVector(W, -r * 0.4))));
  B.add('steel', aim(hex(0.013, 0.007), q.clone().addScaledVector(W, 0.004).addScaledVector(N, 0.004), N));
}

/** Gaine spirale plate (« queue de cochon ») : bande de largeur large, au pas pas, enroulée sur le rayon R le long des points. */
export function gaineSpirale(B, points, R, m, { pas = 0.04, large = 0.033, e = 0.0025, s0 = 0, s1 = null } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map(V3), false, 'centripetal'); c.arcLengthDivisions = 400;
  const L = c.getLength(), a0 = s0, a1 = s1 ?? L, tours = (a1 - a0) / pas, n = Math.max(24, Math.round(tours * 12));
  const N = 240, fr = [], t0 = c.getTangentAt(0), ref = Math.abs(t0.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  let u = new THREE.Vector3().crossVectors(t0, ref).normalize();
  for (let i = 0; i <= N; i++) { const t = c.getTangentAt(i / N); u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); fr.push([t, u, new THREE.Vector3().crossVectors(t, u)]); }
  const pos = [], idx = [], X = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = a0 + ((a1 - a0) * i) / n, f = fr[Math.round((s / L) * N)], a = (i / n) * tours * Math.PI * 2;
    d.copy(f[1]).multiplyScalar(Math.cos(a)).addScaledVector(f[2], Math.sin(a));
    c.getPointAt(Math.min(1, s / L), X);
    for (const [l, h] of [[-large / 2, 0], [-large / 2, e], [large / 2, e], [large / 2, 0]]) {
      // Le plat suit la gaine : un bord de bande reste dans l'axe du boyau, même dans un coude.
      const sl = Math.min(L, Math.max(0, s + l)), Y = c.getPointAt(sl / L), g = fr[Math.round((sl / L) * N)];
      const q = g[1].clone().multiplyScalar(Math.cos(a)).addScaledVector(g[2], Math.sin(a));
      pos.push(...Y.addScaledVector(q, R + h).toArray());
    }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const A = i * 4 + k, C = A + 4; idx.push(A, C, A + 1, A + 1, C, C + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const h = g.toNonIndexed(); h.computeVertexNormals();
  B.soft(m, h);
}

/** Retire d'une pièce reprise les maillages (matière reconnue par re) dont la boîte passe test(boîte), pour les refaire ici. */
export function oter(obj, re, test = () => true) {
  const morts = [];
  obj.updateMatrixWorld(true);
  obj.traverse((o) => { if (o.isMesh && re.test(o.material.name || '') && test(new THREE.Box3().setFromObject(o), o)) morts.push(o); });
  for (const o of morts) o.parent.remove(o);
  return obj;
}

// ================================================================== chenilles et moteur repris de la 5200

/** Hasard répétable (même modèle à chaque chargement). */
function hasard(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/**
 * Chenille F05 posée sur une 6200 : les deux patins détaillés de la page F06 (jaunes) prennent l'état des autres,
 * et les patins de la chaîne sont répartis en quatre états (fonte plus ou moins claire, plus ou moins de boue sèche)
 * au lieu d'un seul. Mêmes maillons, mêmes places ; rien ne change dans la 5200.
 */
export function chenilleEnService(f05, fontes, graine = 0, bati = null) {
  const chaines = [];
  // Bâti, galets et ferrures peints en noir : ternis par la boue, sans liseré poli à chaque arête (il ne frotte pas).
  if (bati) f05.traverse((o) => { if (o.isMesh && /^(black|blackCast)$/.test(o.material.name)) { o.material = bati; o.userData.usureProfil = { graisse: 0.3, frotte: 0.15 }; } });
  f05.traverse((o) => {
    if (!o.isMesh || o.material.name !== 'yellow') return;
    if (o.isInstancedMesh) chaines.push(o);
    else { o.material = fontes[1]; o.userData.hautUsure = 0.14; }
  });
  const m = new THREE.Matrix4();
  for (const o of chaines) {
    const lots = fontes.map(() => []);
    for (let i = 0; i < o.count; i++) lots[Math.floor(hasard(i + graine) * fontes.length)].push(i);
    lots.forEach((lot, k) => {
      if (!lot.length) return;
      const n = new THREE.InstancedMesh(o.geometry.clone(), fontes[k], lot.length);
      lot.forEach((i, j) => { o.getMatrixAt(i, m); n.setMatrixAt(j, m); });
      n.position.copy(o.position); n.quaternion.copy(o.quaternion); n.scale.copy(o.scale);
      n.userData = { ...o.userData, hautUsure: [0.12, 0.14, 0.16, 0.18][k] };
      n.computeBoundingBox(); n.computeBoundingSphere();
      o.parent.add(n);
    });
    o.parent.remove(o);
  }
  return f05;
}

/**
 * Moteur F10 posé sur une 6200, qui n'a pas de surcompresseur : la poulie et son moyeu (repères 1 à 4, courroie du
 * surcompresseur de la 5200) ne sont pas montés, le bout d'arbre est coupé au ras du capot, et le capot du
 * ventilateur a la grille à fentes horizontales des photos. Axe du moteur dans son repère : y = AXE, le long de X.
 */
export function moteurSansPoulie(f10, peinture) {
  const mot = f10.children.find((c) => c.userData.partRef === '5');
  for (const c of [...f10.children]) if (['1', '2', '3', '4'].includes(c.userData.partRef)) f10.remove(c);
  mot.updateMatrixWorld(true);
  const inv = mot.matrixWorld.clone().invert(), M4 = new THREE.Matrix4(), v = new THREE.Vector3();
  // Axe : centre de la face arrière du capot (sommets les plus reculés, avant la poulie).
  let y0 = Infinity, y1 = -Infinity;
  mot.traverse((o) => {
    if (!o.isMesh) return;
    M4.multiplyMatrices(inv, o.matrixWorld);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position;
    const garde = [];
    for (let t = 0; t < p.count; t += 3) {
      let xm = Infinity, plat = true;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(p, t + k).applyMatrix4(M4);
        xm = Math.min(xm, v.x);
        if (v.x > -0.4022 || v.x < -0.4095) plat = false;
        if (v.x < -0.35 && v.x > -0.41 && Math.abs(v.z) < 0.3) { y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      }
      // Arbre qui dépasse et anneaux plats de l'ancienne grille : retirés (la nouvelle grille les couvre).
      if (plat) for (let k = 0; k < 3; k++) garde.push([t + k, true]);
      else if (xm < -0.42) { // triangles de l'arbre : raccourcis, pas effacés
        for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, t + k).applyMatrix4(M4); garde.push([t + k, v.x < -0.42]); }
      } else for (let k = 0; k < 3; k++) garde.push([t + k, false]);
    }
    if (!garde.some((q) => q[1])) return;
    const ng = g.clone(), np = ng.attributes.position, back = M4.clone().invert(); // sommets rentrés derrière la nouvelle grille
    for (const [i, court] of garde) if (court) { v.fromBufferAttribute(p, i).applyMatrix4(M4); v.x = -0.39; v.applyMatrix4(back); np.setXYZ(i, v.x, v.y, v.z); }
    ng.computeBoundingBox(); ng.computeBoundingSphere();
    o.geometry = ng;
  });
  const yAxe = (y0 + y1) / 2;
  // Grille : disque bombé à fentes horizontales, moyeu plein au centre.
  const B = KIT.bag(), R = 0.2;
  const fentes = [];
  for (let i = -6; i <= 6; i++) {
    const y = i * 0.025, l = Math.sqrt(0.172 * 0.172 - y * y);
    const x0 = Math.abs(y) < 0.05 ? 0.058 : 0.012;
    for (const s of [-1, 1]) {
      const pts = [], h = 0.0065;
      for (let k = 0; k <= 4; k++) { const a = -Math.PI / 2 + (k / 4) * Math.PI; pts.push([l - h + Math.cos(a) * h, y + Math.sin(a) * h]); }
      for (let k = 0; k <= 4; k++) { const a = Math.PI / 2 + (k / 4) * Math.PI; pts.push([x0 + h + Math.cos(a) * h, y + Math.sin(a) * h]); }
      fentes.push((s > 0 ? pts : pts.map(([x, yy]) => [-x, yy]).reverse()).slice().reverse());
    }
  }
  const rond = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; });
  const g = KIT.shapeGeo(rond, 0.005, { polys: fentes });
  g.rotateY(-Math.PI / 2);
  g.computeBoundingBox();
  g.translate(-0.409 - g.boundingBox.min.x, yAxe, 0);
  B.add(peinture, g);
  B.add(peinture, aim(revolve([[0, 0], [0.05, 0], [0.047, 0.006, true], [0.02, 0.01, true], [0, 0.01]], 28), [-0.408, yAxe, 0], [-1, 0, 0]));
  B.add('charcoal', aim(cyl(0.186, 0.001, { seg: 40 }), [-0.4041 - 0.0004, yAxe, 0], [1, 0, 0]));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    B.add('steel', aim(hex(0.013, 0.005), [-0.409, yAxe + Math.sin(a) * 0.188, Math.cos(a) * 0.188], [-1, 0, 0]));
  }
  const grille = B.group();
  mot.add(grille);
  f10.traverse((o) => { if (o.isMesh && o.material.name === 'blue') o.material = peinture; });
  return f10;
}
