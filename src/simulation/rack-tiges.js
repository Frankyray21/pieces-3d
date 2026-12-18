// Rack à tiges et tige couchée au plancher (décor de la visite, place-travail.glb), retouchés à la préparation du
// décor, sans nouvel export, comme la visite le fait dans sa propre page (dépôt Visite-Plancher-MRI,
// inter_rack_tiges.js, versions 139 et 237) : l'export de la scène de la visite a été fait sans ces retouches.
//
//  1) Rallonges de la patte du bas retirées (François, 2026-12-17 : « les extensions du bas ne sont pas
//     nécessaires » ; même demande dans la visite le 2026-11-21). Au pied de chaque poteau : le tube carré rouge de
//     2 po glissé dans l'appui court du pied et sorti côté tiges (legExt du modèle rack-tiges-dd), son trou de réglage
//     et sa goupille à anneau (elle ne tient que la rallonge). La patte du bas et son appui court restent : le rack
//     repose sur ses deux pieds, les tiges sur le plancher.
//  2) Filets du bout mâle (pin) des tiges (François, 2026-12-17 : « on ne voit pas les filets sur le bas des tiges
//     de forage »). Les tiges du rack sont des tiges NQ de 3 m (Ø 69,9 / 60,3 mm, modèle rack-tiges-dd) : filet Q
//     conique, 3 filets au pouce (pas de 8,5 mm), bout mâle de 44,45 mm (catalogue Boart Longyear « Coring Rods and
//     Casing », repris par la visite). Le même catalogue demande, au rack, une base de bois ou de caoutchouc « pour
//     protéger les bouts mâles » : le bout mâle est en bas, au plancher, le bout femelle en haut, contre la paroi.
//     Le bas de chaque tige recule de PIN_L (le tube s'arrête à l'épaulement) et un bout mâle tourné prend sa place
//     (face et alésage, chanfrein, cinq filets légèrement coniques, dégagement, épaulement). La tige couchée au
//     plancher (tige NQ de la visite, émerillon au bout haut, bout mâle au sol devant le rack) avait son filet dans
//     la visite, mais l'export l'a simplifié (il n'en restait qu'un cylindre un peu plus mince) : il est refait de
//     même. Une seule maille instanciée pour les 184 bouts mâles du rack (environ 560 triangles chacun), dessinée
//     seulement près du rack (plus loin, un filet fait moins d'un pixel), et un bout mâle pour la tige couchée ; sans
//     ombre portée, sans nouvelle lumière.
import * as THREE from 'three';
import { T2, T25, XP, EXT, TILT, LIFT, NQ } from '../models/rack-tiges-dd/support.js';

// Pose du rack dans la visite (equipements « rack » : pos [1,04 ; 0,23 ; 1,872], lacet π + 0,0306), repère de la visite.
const RACK = { pos: [1.04, 0.23, 1.872], lacet: Math.PI + 0.0306 };
// Rallonge de la patte du bas (support.js, legExt) : tube de 2 po à 0,12 m du pied (repère du support debout), de
// l'intérieur de l'appui court (z = T25/2 + 0,02) au bout (z = EXT) ; trou de réglage à z = 0,5 ; goupille à anneau
// verticale dans l'appui, à z = T25/2 + 0,09.
const Y_RAL = 0.12, Z0_RAL = T25 / 2 + 0.02, Z_TROU = 0.5, Z_GOUP = T25 / 2 + 0.09;
const JEU = 0.0008; // tolérance des tests (les faces intérieures de l'appui court sont à 1,5 mm des faces de la rallonge)

// Bout mâle NQ : rayons de la tige (modèle rack-tiges-dd) ; longueur du bout tourné jusqu'à l'épaulement, pas et
// profondeur des filets, conicité (valeurs de la visite ; conicité et profondeur : valeurs non validées).
const R = NQ.od / 2, RI = NQ.id / 2;
export const PIN_L = 0.058; // de la face du bout à l'épaulement (filet de 44,45 mm, dégagement et épaulement)
const PAS = 0.0085; // 3 filets au pouce
const PORTEE = 4.5; // m : au-delà, les bouts mâles ne sont pas dessinés

/** Profil du bout mâle [rayon, y], y = 0 à la face du bout, vers le corps de la tige. face : avec la face et
 *  l'alésage (au rack, la face est posée au plancher : on ne la voit pas, elle n'est pas dessinée). */
function profilPin(face) {
  const pr = face ? [[RI, PIN_L], [RI, 0], [R - 0.0040, 0]] : [[R - 0.0040, 0]];
  pr.push([R - 0.0034, 0.003]); // chanfrein
  // cinq filets : flanc d'attaque, sommet plat, flanc arrière jusqu'au fond du filet suivant ; le cône s'ouvre vers
  // l'épaulement (+0,9 mm au rayon sur les quatre pas, valeur non validée ; profondeur 1,8 mm, valeur non validée)
  for (let k = 0; k < 5; k++) {
    const y = 0.0055 + k * PAS, c = R - 0.0031 + 0.00022 * k, f = c - 0.0018;
    pr.push([f, y], [c, y + 0.0025], [c, y + 0.0040]);
  }
  pr.push([R - 0.0040, 0.0475], [R - 0.0032, 0.049], [R - 0.0004, 0.054], [R, PIN_L]); // dégagement, épaulement
  return pr;
}

/** Tour d'un profil autour de Y : normales propres à chaque segment du profil (arêtes des filets nettes), lisses
 *  autour de l'axe ; seg facettes, la première à l'angle 0 (sur +Z). */
function tour(pr, seg) {
  const pos = [], nor = [], idx = [];
  for (let i = 0; i < pr.length - 1; i++) {
    const [r0, y0] = pr[i], [r1, y1] = pr[i + 1], dr = r1 - r0, dy = y1 - y0, l = Math.hypot(dr, dy);
    if (l < 1e-9) continue;
    const nr = dy / l, ny = -dr / l, base = pos.length / 3;
    for (let j = 0; j <= seg; j++) {
      const t = (j / seg) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
      pos.push(r0 * s, y0, r0 * c, r1 * s, y1, r1 * c);
      nor.push(nr * s, ny, nr * c, nr * s, ny, nr * c);
    }
    for (let j = 0; j < seg; j++) { const a = base + 2 * j; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Retire d'un maillage indexé les triangles dont les trois sommets (un seul si unSeul) passent le test (sommets pris
 *  dans le repère donné par versRepere). */
function retirerTriangles(o, versRepere, test, unSeul = false) {
  const g = o.geometry, I = g.index, P = g.attributes.position;
  if (!I) return 0;
  const M = new THREE.Matrix4().multiplyMatrices(versRepere, o.matrixWorld);
  const v = new THREE.Vector3(), ok = new Uint8Array(P.count);
  for (let i = 0; i < P.count; i++) ok[i] = test(v.fromBufferAttribute(P, i).applyMatrix4(M)) ? 1 : 0;
  const garde = [];
  for (let k = 0; k < I.count; k += 3) {
    const a = I.getX(k), b = I.getX(k + 1), c = I.getX(k + 2);
    if (!(unSeul ? ok[a] || ok[b] || ok[c] : ok[a] && ok[b] && ok[c])) garde.push(a, b, c);
  }
  const n = (I.count - garde.length) / 3;
  if (n) { g.setIndex(garde); g.computeBoundingSphere(); }
  return n;
}

/** Morceaux reliés par leurs triangles (indices ; l'export a soudé des sommets de tiges voisines qui se touchent,
 *  les positions confondues ne servent donc pas) : listes de sommets. */
function morceaux(g) {
  const I = g.index, n = g.attributes.position.count, par = new Int32Array(n);
  const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let i = 0; i < n; i++) par[i] = i;
  if (I) for (let k = 0; k < I.count; k += 3) { const a = f(I.getX(k)); par[f(I.getX(k + 1))] = a; par[f(I.getX(k + 2))] = f(a); }
  const M = new Map();
  for (let i = 0; i < n; i++) { const r = f(i); if (!M.has(r)) M.set(r, []); M.get(r).push(i); }
  return [...M.values()];
}

/**
 * Retouche le rack à tiges et la tige couchée du décor. groupe : groupe du décor (repère de la visite tourné) ;
 * pdt : la scène de place-travail.glb (dans groupe). Rend un bilan (nombres de triangles retirés, bouts mâles).
 */
export function retoucherRack(groupe, pdt) {
  groupe.updateMatrixWorld(true);
  // repère du support debout (support.js : X le long des traverses, Y le long des poteaux, +Z côté tiges, pieds
  // en Y = 0) → monde : pose de la visite, puis le support incliné à 78° vers la paroi (support.js, W)
  const versMonde = groupe.matrixWorld.clone()
    .multiply(new THREE.Matrix4().makeTranslation(...RACK.pos))
    .multiply(new THREE.Matrix4().makeRotationY(RACK.lacet))
    .multiply(new THREE.Matrix4().makeTranslation(0, LIFT, 0))
    .multiply(new THREE.Matrix4().makeRotationX(-TILT));
  const versSupport = versMonde.clone().invert();
  const bilan = { rallonges: 0, trous: 0, goupilles: 0, tiges: 0, tigeSol: false };
  const matPin = materiauPin();

  // ---- 1) rallonges de la patte du bas, leur trou de réglage et leur goupille (matières rouge, oxyde noir, zinc)
  const cote = (v) => Math.abs(Math.abs(v.x) - XP);
  const rallonge = (v) => cote(v) <= T2 / 2 + JEU && Math.abs(v.y - Y_RAL) <= T2 / 2 + JEU && v.z >= Z0_RAL - 0.002 && v.z <= EXT + 0.002;
  const trou = (v) => Math.hypot(cote(v), v.z - Z_TROU) <= 0.0095 && Math.abs(v.y - Y_RAL) <= T2 / 2 + 0.002;
  const goupille = (v) => Math.hypot(cote(v), v.z - Z_GOUP) <= 0.016 && v.y > 0.06 && v.y < 0.2;
  const tiges = [];
  let tigeSol = null;
  pdt.traverse((o) => {
    if (!o.isMesh) return;
    const nom = o.material?.name || '';
    if (nom === 'red') bilan.rallonges += retirerTriangles(o, versSupport, rallonge);
    else if (nom === 'blackOxide') bilan.trous += retirerTriangles(o, versSupport, trou);
    else if (nom === 'zinc') bilan.goupilles += retirerTriangles(o, versSupport, goupille);
    else if (/^rod/.test(nom)) tiges.push(o);
    if (o.name === 'Tige_NQ_swivel') tigeSol = o;
  });

  // ---- 2) bouts mâles des tiges du rack. Chaque tige (tube à 14 facettes) est faite de quatre morceaux (paroi
  // extérieure, paroi intérieure, deux bouts), debout dans le repère du support : regroupés par leur axe (x, z), ils
  // donnent la tige ; son bas recule de PIN_L, un bout mâle prend sa place.
  const poses = [];
  const v = new THREE.Vector3(), A = new THREE.Matrix4(), B = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0);
  for (const o of tiges) {
    const P = o.geometry.attributes.position;
    A.multiplyMatrices(versSupport, o.matrixWorld); // sommet → repère du support
    B.copy(A).invert();
    const axes = [];
    for (const L of morceaux(o.geometry)) {
      const pts = L.map((i) => v.fromBufferAttribute(P, i).applyMatrix4(A).clone());
      let xc = 0, zc = 0;
      for (const p of pts) { xc += p.x; zc += p.z; }
      xc /= pts.length; zc /= pts.length;
      let t = axes.find((a) => Math.hypot(a.x - xc, a.z - zc) < 0.01); // tiges voisines : 70 mm d'axe à axe
      if (!t) axes.push(t = { x: xc, z: zc, L: [], pts: [] });
      t.L.push(...L); t.pts.push(...pts);
    }
    for (const t of axes) {
      // axe : milieu de la boîte (la moyenne des sommets penche vers la couture des parois, sommet doublé)
      const b = new THREE.Box3().setFromPoints(t.pts), y0 = b.min.y;
      if (Math.abs(b.max.y - y0 - NQ.len) > 0.05) continue; // pas une tige entière
      t.x = (b.min.x + b.max.x) / 2; t.z = (b.min.z + b.max.z) / 2;
      let phase = null;
      t.L.forEach((i, j) => {
        const p = t.pts[j];
        if (p.y > y0 + 0.003) return;
        if (phase === null && Math.hypot(p.x - t.x, p.z - t.z) > (R + RI) / 2) phase = Math.atan2(p.x - t.x, p.z - t.z);
        p.y += PIN_L;
        p.applyMatrix4(B);
        P.setXYZ(i, p.x, p.y, p.z);
      });
      poses.push(new THREE.Matrix4().multiplyMatrices(versMonde, new THREE.Matrix4().makeTranslation(t.x, y0, t.z).multiply(new THREE.Matrix4().makeRotationY(phase || 0))));
    }
    P.needsUpdate = true;
    o.geometry.computeBoundingSphere();
  }
  bilan.tiges = poses.length;

  // ---- bout mâle de la tige couchée : axe par ses arêtes longues (le corps de la tige, 2,94 m), épaulement au bout
  // bas ; le reste du filet simplifié de l'export est retiré
  if (tigeSol) {
    const g = tigeSol.geometry, P = g.attributes.position, I = g.index, W = tigeSol.matrixWorld;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), axe = new THREE.Vector3();
    const bas = new THREE.Vector3();
    let n = 0;
    for (let k = 0; I && k < I.count; k += 3) {
      for (let j = 0; j < 3; j++) {
        a.fromBufferAttribute(P, I.getX(k + j)).applyMatrix4(W);
        b.fromBufferAttribute(P, I.getX(k + (j + 1) % 3)).applyMatrix4(W);
        if (a.distanceTo(b) < 2) continue;
        if (a.y > b.y) { const t = a.clone(); a.copy(b); b.copy(t); }
        axe.add(d.subVectors(a, b).normalize()); // vers le bout bas
        bas.add(a); n++;
      }
    }
    if (n >= 8) {
      axe.normalize(); bas.divideScalar(n); // centre de l'anneau de l'épaulement
      const versAxe = new THREE.Matrix4().makeBasis(...repere(axe)).setPosition(bas).invert();
      // triangles qui touchent la zone au-delà de l'épaulement, près de l'axe (les arêtes longues du corps partent de
      // l'anneau de l'épaulement : elles restent)
      const enlever = (q) => q.z > 0.004 && Math.hypot(q.x, q.y) < 0.045;
      bilan.tigeSolTriangles = retirerTriangles(tigeSol, versAxe, enlever, true);
      // anneau de l'épaulement remis rond (l'export l'a laissé entre 34,3 et 35,6 mm de rayon), normales radiales
      // (celles de l'export, prises sur l'épaulement, assombrissaient le bout du corps)
      const M = new THREE.Matrix4().multiplyMatrices(versAxe, W), Mi = M.clone().invert(), q = new THREE.Vector3();
      const versNormale = new THREE.Matrix3().getNormalMatrix(Mi), N = g.attributes.normal;
      for (let i = 0; i < P.count; i++) {
        q.fromBufferAttribute(P, i).applyMatrix4(M);
        const r = Math.hypot(q.x, q.y);
        if (Math.abs(q.z) > 0.0015 || r < 0.03 || r > 0.04) continue;
        if (N) { const n = new THREE.Vector3(q.x / r, q.y / r, 0).applyMatrix3(versNormale).normalize(); N.setXYZ(i, n.x, n.y, n.z); }
        q.set((q.x * R) / r, (q.y * R) / r, 0).applyMatrix4(Mi);
        P.setXYZ(i, q.x, q.y, q.z);
      }
      P.needsUpdate = true;
      if (N) N.needsUpdate = true;
      // bout mâle à 28 facettes, comme le corps de cette tige, avec sa face et son alésage (on les voit)
      const pin = new THREE.Mesh(tour(profilPin(true), 28), matPin);
      pin.name = 'Tige_sol_bout_male';
      bas.addScaledVector(axe, PIN_L); // face du bout
      pin.matrix.compose(bas, new THREE.Quaternion().setFromUnitVectors(Y, axe.negate()), new THREE.Vector3(1, 1, 1)).premultiply(groupe.matrixWorld.clone().invert());
      pin.matrixAutoUpdate = false;
      pin.castShadow = false;
      pin.receiveShadow = true;
      groupe.add(pin);
      bilan.tigeSol = true;
    }
  }

  // ---- maille instanciée des bouts mâles des tiges du rack
  if (poses.length) {
    const pins = new THREE.InstancedMesh(tour(profilPin(false), 14), matPin, poses.length);
    pins.name = 'Tiges_bouts_males';
    const inv = groupe.matrixWorld.clone().invert();
    poses.forEach((m, i) => pins.setMatrixAt(i, inv.clone().multiply(m)));
    pins.instanceMatrix.needsUpdate = true;
    pins.computeBoundingSphere();
    pins.castShadow = false;
    pins.receiveShadow = true;
    groupe.add(pins);
    pins.updateMatrixWorld(true);
    const centre = pins.boundingSphere.center.clone().applyMatrix4(pins.matrixWorld), loin = (PORTEE + pins.boundingSphere.radius) ** 2;
    const tous = poses.length;
    pins.onBeforeRender = (r, s, cam) => { pins.count = cam.position.distanceToSquared(centre) < loin ? tous : 0; };
    bilan.bouts = tous;
    bilan.trianglesParBout = pins.geometry.index.count / 3;
  }
  return bilan;
}

/** Acier tourné des filets, enduit de graisse à filets : gris acier un peu chaud, plus lisse que le corps des tiges. */
const materiauPin = () => new THREE.MeshStandardMaterial({ name: 'Tiges_bouts_males', color: 0x5b5852, metalness: 0.5, roughness: 0.42 });

/** Base orthonormée (x, y, z) dont z est la direction donnée. */
function repere(z) {
  const x = new THREE.Vector3().crossVectors(Math.abs(z.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), z).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  return [x, y, z.clone()];
}
