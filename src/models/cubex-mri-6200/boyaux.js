// Boyaux pendants des Cubex 6200 : le tracé vient de boyaux-trajets.js (calculé par scripts/cordes-cubex6200.mjs,
// corde lourde tenue à ses deux bouts et laissée tomber sur les pièces) ; ici, la gaine, les embouts et les
// protections. Un boyau pend entre ses appuis : aucune arche libre (demande de François).
import * as THREE from 'three';
import { KIT } from '../cubex-mri-5200/tank.js';

const { V3, aim, cyl, revolve, hex } = KIT;

/** Longueurs du six-pans et de la douille d'un embout serti. */
const embout = (r) => ({ Ln: Math.min(0.03, r * 1.3), Lf: Math.min(0.075, r * 3.2) });

/** Embout serti à l'orifice P, sortie d (vers le boyau). */
function sertir(B, P, d, r, fit) {
  const { Ln, Lf } = embout(r), rf = r * 1.28;
  const at = (s) => P.clone().addScaledVector(d, s);
  B.add(fit, aim(hex(r * 2.6, Ln), at(Ln / 2), d));
  B.add(fit, aim(revolve([[r * 0.8, 0], [rf * 0.94, 0], [rf, Lf * 0.08], [rf, Lf * 0.34], [rf * 0.95, Lf * 0.4], [rf, Lf * 0.46],
    [rf, Lf * 0.64], [rf * 0.95, Lf * 0.7], [rf, Lf * 0.76], [rf, Lf * 0.95], [r * 1.02, Lf]], 16), at(Ln), d));
}

/**
 * Pose un boyau de trajet connu. t : { r, p: [points], da, db, ends: [bool, bool] }.
 * o : { cover, fit, spirale: matière de la gaine en queue de cochon, s0, s1 : portion gainée, tours }.
 */
export function boyau(B, t, { cover = '~hose', fit = 'steel', spirale = null, s0 = 0.04, s1 = 0.96 } = {}) {
  const { r } = t, pts = t.p.map(V3);
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L = curve.getLength();
  const n = Math.max(16, Math.min(150, Math.round(L / Math.max(0.018, r * 0.9))));
  B.soft(cover, new THREE.TubeGeometry(curve, n, r, r < 0.02 ? 10 : 16, false));
  const [ea, eb] = t.ends || [true, true];
  if (ea) sertir(B, pts[0], V3(t.da).normalize(), r, fit);
  if (eb) sertir(B, pts[pts.length - 1], V3(t.db).normalize(), r, fit);
  if (spirale) queueDeCochon(B, curve, s0, s1, r, spirale);
  return curve;
}

/** Gaine spirale plate en plastique (« queue de cochon ») autour d'un boyau. */
function queueDeCochon(B, curve, s0, s1, r, m) {
  const L = curve.getLength() * (s1 - s0), pas = Math.max(0.028, r * 0.85), tours = L / pas, n = Math.round(tours * 11);
  const fr = curve.computeFrenetFrames(200, false), pts = [];
  for (let i = 0; i <= n; i++) {
    const u = s0 + ((s1 - s0) * i) / n, j = Math.round(u * 200), a = (i / n) * tours * Math.PI * 2;
    pts.push(curve.getPointAt(u).addScaledVector(fr.normals[j], Math.cos(a) * r * 1.1).addScaledVector(fr.binormals[j], Math.sin(a) * r * 1.1));
  }
  B.soft(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, Math.max(0.004, r * 0.16), 5, false));
}

/** Coude d'acier à 90° : pied en p (sortie du bloc vers +Y), puis sortie selon d (horizontale). */
export function coude(B, p, d, r, fit = 'steel') {
  const P = V3(p), D = V3(d).normalize(), R = r * 1.5, h = r * 1.6, up = new THREE.Vector3(0, 1, 0);
  B.add(fit, aim(hex(r * 2.7, r * 1.1), P.clone().addScaledVector(up, r * 0.55), up));
  B.add(fit, aim(cyl(r, h, { seg: 16 }), P.clone().addScaledVector(up, h / 2), up));
  const arc = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI / 2;
    arc.push(P.clone().addScaledVector(up, h + Math.sin(a) * R).addScaledVector(D, (1 - Math.cos(a)) * R));
  }
  B.add(fit, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 10, r, 16, false));
}
/** Sortie du coude (là où se visse le boyau). */
export const sortieCoude = (p, d, r) => [p[0] + d[0] * r * 1.5, p[1] + r * 3.1, p[2] + d[2] * r * 1.5];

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
