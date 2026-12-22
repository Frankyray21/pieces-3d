// Console de la STM-1500 (place de travail de la Visite Plancher MRI, equipement-stm.glb) rendue vivante :
//   - cinq manomètres (PRESSURE GAUGE 0–5000 psi ; HOLD BACK, WATER PUMP, ROTATION PUMP 0–3000 psi ; FEED PUMP 0–400 psi) :
//     le boîtier « CONSOLE SYSTEM » porte les cadrans peints dans sa texture (atlas de la visite, A1). Les cadrans y sont
//     redessinés sans aiguille (même dessin que la visite, cadran(… sansAiguille)), et cinq aiguilles en mailles à part
//     tournent dessus selon les pressions que donne la foreuse à chaque étape ;
//   - quatre boutons de réglage du panneau du bas (PRESSURE GAUGE, SCREW ROD, TORQUE ROTATION, FAST FEED PRESS.) et LOW
//     FEED PRESSURE : sortis du maillage noir de la console (refaits moletés, ronds) et tournés quand l'opérateur change
//     un réglage ;
//   - six leviers (deux du distributeur de gauche, manette de rotation et deux leviers du distributeur de droite, manette
//     du dessus) : sortis de leurs maillages et inclinés de ±15° autour de leur chape, selon les commandes de l'étape ;
//   - boutons (arrêt d'urgence, START, STOP, RESET) et voyants du boîtier refaits ronds et lisses, face redessinée avec
//     une usure fine (console-commandes.js).
// La texture du boîtier est retournée verticalement à l'export (ligne d'image = 512 − y de l'atlas de la visite) : le
// dessin se fait dans le repère de la visite, sous une symétrie.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dessinerFace, commandesConsole, retirerTriangles } from './console-commandes.js';

const PI = Math.PI;
const ENCRE = '#16140d';
// atlas 1 de la visite (px d'une image de 512) : gros cadran, puis les quatre petits de gauche à droite
const A1 = { gros: [384, 0, 128, 128], petits: [[384, 128, 88, 88], [384, 216, 88, 88], [384, 304, 88, 88], [384, 392, 88, 88]] };
// échelles (visite, CADRANS_OPT) : n graduations majeures de « unite » psi
export const CADRANS = [
  { nom: 'PRESSURE GAUGE', fond0: '#f1e7c2', fond1: '#d6c99c', n: 10, pas: 2, unite: 500 },
  { nom: 'HOLD BACK', n: 6, pas: 2, unite: 500 },
  { nom: 'WATER PUMP', n: 6, pas: 2, unite: 500 },
  { nom: 'FEED PUMP', n: 4, pas: 2, unite: 100 },
  { nom: 'ROTATION PUMP', n: 6, pas: 2, unite: 500 },
].map((o) => ({ fond0: '#f4f4ee', fond1: '#d6d6cf', ...o, max: o.n * o.unite }));

function txt(g, s, x, y, px) {
  g.font = `bold ${px}px Arial, Helvetica, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ENCRE;
  g.fillText(s, x, y);
}

/** Cadran sans aiguille (visite, cadran() avec sansAiguille), carré q = [x, y, côté] de l'atlas. */
function cadran(g, q, o) {
  const d = q[2], cx = q[0] + d / 2, cy = q[1] + d / 2, r = d / 2, A0 = 135;
  const pol = (a, rr) => [cx + Math.cos((a * PI) / 180) * rr, cy + Math.sin((a * PI) / 180) * rr];
  g.save(); g.beginPath(); g.rect(q[0], q[1], d, d); g.clip();
  g.fillStyle = '#151617'; g.fillRect(q[0], q[1], d, d);
  const gr = g.createRadialGradient(cx - r * 0.2, cy - r * 0.3, r * 0.1, cx, cy, r); gr.addColorStop(0, o.fond0); gr.addColorStop(1, o.fond1);
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r * 0.985, 0, 2 * PI); g.fill();
  g.strokeStyle = '#131313'; g.lineCap = 'butt'; g.lineWidth = d * 0.012;
  g.beginPath(); g.arc(cx, cy, r * 0.88, (A0 * PI) / 180, ((A0 + 270) * PI) / 180); g.stroke();
  for (let k = 0; k <= o.n * 5; k++) {
    const maj = k % 5 === 0, p0 = pol(A0 + (270 * k) / (o.n * 5), r * (maj ? 0.72 : 0.79)), p1 = pol(A0 + (270 * k) / (o.n * 5), r * 0.88);
    g.lineWidth = maj ? d * 0.02 : d * 0.009; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
  }
  for (let k = 0; k <= o.n; k += o.pas) { const p = pol(A0 + (270 * k) / o.n, r * 0.55); txt(g, String(k * o.unite), p[0], p[1], Math.max(7, Math.round(d * 0.088))); }
  txt(g, 'psi', cx, cy + r * 0.34, Math.max(7, Math.round(d * 0.09)));
  g.fillStyle = '#2a55a8'; g.fillRect(cx - r * 0.3, cy + r * 0.54, r * 0.6, Math.max(2, r * 0.07)); g.fillRect(cx - r * 0.18, cy + r * 0.66, r * 0.36, Math.max(1.5, r * 0.04));
  // reflet : petite tache douce sur la vitre (un grand croissant à bord net ressemblait à un cadran à moitié rempli d'eau)
  g.save(); g.translate(cx - r * 0.36, cy - r * 0.52); g.rotate(-0.55); g.scale(1, 0.5);
  const gl = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.3); gl.addColorStop(0, 'rgba(255,255,255,0.3)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gl; g.beginPath(); g.arc(0, 0, r * 0.3, 0, 2 * PI); g.fill(); g.restore();
  const gv = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gv.addColorStop(0, 'rgba(255,255,255,0.14)'); gv.addColorStop(0.45, 'rgba(255,255,255,0)'); gv.addColorStop(1, 'rgba(60,50,30,0.16)');
  g.fillStyle = gv; g.beginPath(); g.arc(cx, cy, r * 0.985, 0, 2 * PI); g.fill();
  g.strokeStyle = 'rgba(20,20,20,0.85)'; g.lineWidth = d * 0.03; g.beginPath(); g.arc(cx, cy, r * 0.985, 0, 2 * PI); g.stroke();
  g.restore();
}

/** Point du maillage (monde), directions monde des axes u et v de la texture et normale (monde, si le maillage en
 *  porte), au point (u, v) de la texture. */
function pointUV(mesh, u, v) {
  const g = mesh.geometry, P = g.attributes.position, U = g.attributes.uv, I = g.index;
  const n = I ? I.count : P.count, id = (k) => (I ? I.getX(k) : k);
  const a = new THREE.Vector2(), b = new THREE.Vector2(), c = new THREE.Vector2();
  for (let k = 0; k < n; k += 3) {
    const ia = id(k), ib = id(k + 1), ic = id(k + 2);
    a.fromBufferAttribute(U, ia); b.fromBufferAttribute(U, ib); c.fromBufferAttribute(U, ic);
    const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (Math.abs(d) < 1e-12) continue;
    const l1 = ((b.y - c.y) * (u - c.x) + (c.x - b.x) * (v - c.y)) / d, l2 = ((c.y - a.y) * (u - c.x) + (a.x - c.x) * (v - c.y)) / d, l3 = 1 - l1 - l2;
    if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
    const pa = new THREE.Vector3().fromBufferAttribute(P, ia).applyMatrix4(mesh.matrixWorld);
    const pb = new THREE.Vector3().fromBufferAttribute(P, ib).applyMatrix4(mesh.matrixWorld);
    const pc = new THREE.Vector3().fromBufferAttribute(P, ic).applyMatrix4(mesh.matrixWorld);
    const p = pa.clone().multiplyScalar(l1).addScaledVector(pb, l2).addScaledVector(pc, l3);
    // jacobien : dP = du·Pu + dv·Pv
    const e1 = pb.clone().sub(pa), e2 = pc.clone().sub(pa), du1 = b.x - a.x, dv1 = b.y - a.y, du2 = c.x - a.x, dv2 = c.y - a.y;
    const det = du1 * dv2 - du2 * dv1;
    const Pu = e1.clone().multiplyScalar(dv2).addScaledVector(e2, -dv1).divideScalar(det);
    const Pv = e2.clone().multiplyScalar(du1).addScaledVector(e1, -du2).divideScalar(det);
    const N = g.attributes.normal;
    const n = N ? new THREE.Vector3().fromBufferAttribute(N, ia).multiplyScalar(l1)
      .addScaledVector(new THREE.Vector3().fromBufferAttribute(N, ib), l2).addScaledVector(new THREE.Vector3().fromBufferAttribute(N, ic), l3)
      .applyMatrix3(new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)).normalize() : null;
    return { p, Pu, Pv, n };
  }
  return null;
}

/** Aiguille effilée et moyeu, dans le plan XY (pointe vers +X), à poser sur le cadran. */
function geoAiguille(r) {
  const l0 = 0.03 * r, l1 = 0.012 * r, z1 = -0.0012, z2 = -0.0016, nS = 14; // −Z : hors du boîtier (Z = x × y de l'atlas entre dans la face)
  const p = [-0.2 * r, -l0, z1, 0.7 * r, -l1, z1, 0.74 * r, 0, z1, 0.7 * r, l1, z1, -0.2 * r, l0, z1];
  const ix = [0, 1, 3, 1, 2, 3, 0, 3, 4];
  p.push(0, 0, z2);
  for (let s = 0; s < nS; s++) { p.push(Math.cos((s / nS) * 2 * PI) * 0.1 * r, Math.sin((s / nS) * 2 * PI) * 0.1 * r, z2); ix.push(5, 6 + s, 6 + ((s + 1) % nS)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

/** Bouton moleté (visite, molete()) : prisme à n dents, puis chapeau bombé ; axe −X (sortant du panneau), centré
 *  sur sa longueur h, rayon r (m). */
function geoMolette(r, h, n = 22) {
  const s = new THREE.Shape();
  for (let k = 0; k < 2 * n; k++) {
    const a = (k / (2 * n)) * 2 * PI, rr = k % 2 ? r * 0.93 : r;
    if (k) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const corps = new THREE.ExtrudeGeometry(s, { depth: h * 0.86, bevelEnabled: false, curveSegments: 1 });
  const chapeau = new THREE.LatheGeometry([[r * 0.93, h * 0.86], [r * 0.915, h * 0.9], [r * 0.88, h * 0.94], [r * 0.8, h * 0.975], [r * 0.6, h * 0.995], [0, h]]
    .map(([x, y]) => new THREE.Vector2(x, y)), 44).rotateX(PI / 2).toNonIndexed();
  const g = mergeGeometries([corps, chapeau]);
  corps.dispose(); chapeau.dispose();
  return g.translate(0, 0, -h / 2).rotateY(-PI / 2); // +Z → −X
}

// Leviers de la console (repère du monde, relevés sur le maillage : tiges, pommeaux et chapes ; mêmes pivots et même
// angle que la visite, inter_console.js). pivot : centre de la chape ; axe : direction de la tige au neutre ; pommeau :
// distance du pivot au centre du pommeau (m), tant que le levier n'est pas sorti du maillage (ensuite, elle est mesurée).
// gaine : [rayon, distance] de la partie du bas (soufflet), au-delà le rayon est celui du pommeau (rayon).
const PENTE = [-Math.SQRT1_2, Math.SQRT1_2]; // leviers du pupitre : perpendiculaires à sa pente de 45°
const LEVIERS = [
  // distributeur de gauche (SDS150)
  { id: 'avanceLente', pivot: [-3.919, 0.830, 1.365], axe: PENTE, pommeau: 0.194, gaine: [0.022, 0.06], rayon: 0.022 }, // LOW FEED : DRILL / RETRACT
  { id: 'mandrin', pivot: [-3.919, 0.830, 1.455], axe: PENTE, pommeau: 0.194, gaine: [0.022, 0.06], rayon: 0.022 }, // CHUCK : OPEN / CLAMP
  // distributeur de droite (SD25)
  { id: 'rotation', pivot: [-3.959, 0.825, 1.662], axe: PENTE, pommeau: 0.223, gaine: [0.022, 0.06], rayon: 0.034 }, // ROTATION DRILL (manette à soufflet)
  { id: 'vissage', pivot: [-3.959, 0.825, 1.728], axe: PENTE, pommeau: 0.257, gaine: [0.022, 0.06], rayon: 0.022 }, // SCREW / UNSCREW ROD
  { id: 'avanceRapide', pivot: [-3.959, 0.825, 1.794], axe: PENTE, pommeau: 0.257, gaine: [0.022, 0.06], rayon: 0.022 }, // FAST FEED
  // manette du dessus, penchée de 0,1 rad vers le foreur au neutre. HYPOTHÈSE : WIRE LINE (C), treuil du câble (la plaque
  // du pupitre annonce trois fonctions à gauche pour deux leviers) ; à confirmer par François.
  { id: 'haut', pivot: [-3.666, 1.460, 1.455], axe: [-Math.sin(0.1), Math.cos(0.1)], pommeau: 0.194, gaine: [0.01, 0.12], rayon: 0.02 },
];
const ANGLE_LEVIER = (15 * PI) / 180;
const T_LEVIER = 0.08; // constante de temps (s) : 95 % de la course en 0,25 s

/** Leviers sortis des maillages noir (pommeaux, soufflets) et acier (tiges), même matière, chacun sous un pivot à sa
 *  chape, ajouté à objet. Un triangle n'est pris que si ses trois sommets sont dans l'enveloppe du levier : les tôles,
 *  plaques et écrous voisins restent entiers. Un levier incomplet (moins de triangles que prévu) reste dans le maillage.
 *  Rend { id: { pivot | null, val, bout (centre du pommeau au neutre, depuis le pivot), pos (monde), triangles } }. */
function sortirLeviers(objet, noir, acier) {
  const mailles = [{ o: noir, min: 40 }, { o: acier, min: 8 }]; // relevé : 72 à 414 noirs, 14 à 20 d'acier par levier
  const v = new THREE.Vector3();
  // sommet v (depuis le pivot) dans l'enveloppe du levier L ?
  const dedans = (L) => {
    const h = v.x * L.axe[0] + v.y * L.axe[1];
    if (h < 0.005 && L.id !== 'haut') return false;
    if (h < -0.006 || h > 0.32) return false;
    return Math.hypot(v.x * L.axe[1] - v.y * L.axe[0], v.z) < (h < L.gaine[1] ? L.gaine[0] : L.rayon);
  };
  const pris = mailles.map(({ o }) => {
    const t = LEVIERS.map(() => []), I = o?.geometry.index;
    if (!I) return t;
    const P = o.geometry.attributes.position, n = P.count;
    // levier de chaque sommet (−1 : aucun), une fois par sommet
    const lev = new Int8Array(n).fill(-1);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < LEVIERS.length && lev[i] < 0; j++) {
        const [x, y, z] = LEVIERS[j].pivot;
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
        v.x -= x; v.y -= y; v.z -= z;
        if (dedans(LEVIERS[j])) lev[i] = j;
      }
    }
    for (let k = 0; k < I.count; k += 3) {
      const j = lev[I.getX(k)];
      if (j >= 0 && lev[I.getX(k + 1)] === j && lev[I.getX(k + 2)] === j) t[j].push(k);
    }
    return t;
  });
  const sortis = LEVIERS.map((_, j) => mailles.every(({ min }, q) => pris[q][j].length >= min));
  const leviers = {};
  LEVIERS.forEach((L, j) => {
    const pivot = sortis[j] ? new THREE.Group() : null;
    const base = new THREE.Vector3(...L.pivot);
    if (pivot) { pivot.name = `console-levier-${L.id}`; pivot.position.copy(base); objet.add(pivot); }
    leviers[L.id] = { pivot, base, val: 0, bout: new THREE.Vector3(...L.axe, 0).multiplyScalar(L.pommeau), pos: new THREE.Vector3(), triangles: 0 };
  });
  mailles.forEach(({ o }, q) => {
    if (!o?.geometry.index) return;
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index;
    const N3 = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), enleves = new Set();
    LEVIERS.forEach((L, j) => {
      if (!sortis[j]) return;
      const B = leviers[L.id], p = [], nn = [];
      let h0 = Infinity, h1 = -Infinity; // étendue du pommeau le long de la tige
      for (const k of pris[q][j]) {
        enleves.add(k);
        for (let s = 0; s < 3; s++) {
          const i = I.getX(k + s);
          v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).sub(B.base); p.push(v.x, v.y, v.z);
          const h = v.x * L.axe[0] + v.y * L.axe[1];
          if (h > L.gaine[1]) { h0 = Math.min(h0, h); h1 = Math.max(h1, h); }
          if (N) { v.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); nn.push(v.x, v.y, v.z); }
        }
      }
      if (o === noir && h1 > h0) B.bout.set(...L.axe, 0).multiplyScalar((h0 + h1) / 2);
      const gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      if (N) gg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); else gg.computeVertexNormals();
      const m = new THREE.Mesh(gg, o.material);
      m.name = `${B.pivot.name}-${o === noir ? 'pommeau' : 'tige'}`;
      m.castShadow = o.castShadow; m.receiveShadow = true;
      B.pivot.add(m);
      B.triangles += pris[q][j].length;
    });
    if (!enleves.size) return;
    const garde = [];
    for (let k = 0; k < I.count; k += 3) if (!enleves.has(k)) garde.push(I.getX(k), I.getX(k + 1), I.getX(k + 2));
    g.setIndex(garde);
  });
  Object.values(leviers).forEach(poserLevier);
  return leviers;
}

/** Incline le levier selon val (−1 tiré vers le foreur, −X ; +1 poussé vers la console) et met à jour son pommeau. */
function poserLevier(B) {
  if (!B.pivot) { B.pos.copy(B.base).add(B.bout); return; } // resté dans le maillage : position fixe
  const a = -B.val * ANGLE_LEVIER;
  B.pivot.rotation.z = a;
  const c = Math.cos(a), s = Math.sin(a);
  B.pos.set(B.base.x + B.bout.x * c - B.bout.y * s, B.base.y + B.bout.x * s + B.bout.y * c, B.base.z + B.bout.z);
}

/** Console animée. groupe : décor (plancher) déjà placé, pas encore dans la scène (son repère est celui du monde).
 *  fin : texture du boîtier dessinée en double résolution (1024 px : libellés et rayures fines nets de près).
 *  Rend { objet (aiguilles et boutons, repère du monde), maj(dt, { psi: [5 valeurs], boutons: { id: angle },
 *  leviers: { id: −1 à +1 } }), positionLevier(id), voyant(id, allume) } ou null. */
export function consoleSTM(groupe, { fin = false } = {}) {
  groupe.updateMatrixWorld(true);
  let boitier = null, noir = null, acier = null;
  let rouge = null, chrome = null, jaune = null, lampe = null;
  groupe.traverse((o) => {
    if (o.name === 'Console63_boitier') boitier = o; else if (o.name === 'Console_5') noir = o; else if (o.name === 'Console_4') acier = o; else if (o.name === 'Console_8') rouge = o;
    else if (o.name === 'Console_12') chrome = o; else if (o.name === 'Console_9') jaune = o; else if (o.name === 'Console_10') lampe = o;
  });
  if (!boitier?.material?.map?.image) return null;

  // ---- face du boîtier redessinée (usure fine), cadrans redessinés sans aiguille
  const img = boitier.material.map.image, ech = fin ? 2 : 1, W = img.width * ech;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = img.height * ech;
  const g = cv.getContext('2d');
  g.drawImage(img, 0, 0, cv.width, cv.height);
  g.save();
  g.scale(W / 512, W / 512);
  g.translate(0, 512); g.scale(1, -1); // texture retournée à l'export
  dessinerFace(g);
  CADRANS.forEach((o, k) => cadran(g, k ? A1.petits[k - 1] : A1.gros, o));
  g.restore();
  boitier.material.map.image = cv; // texture partagée : tous les maillages qui la portent sont redessinés
  boitier.material.map.needsUpdate = true;
  const objet = new THREE.Group();
  objet.name = 'console-vivante';

  // ---- aiguilles : centre de chaque cadran retrouvé par la texture (u = x / 512, v = 1 − y / 512)
  const matAig = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide });
  const aiguilles = CADRANS.map((o, k) => {
    const q = k ? A1.petits[k - 1] : A1.gros, d = q[2];
    const t = pointUV(boitier, (q[0] + d / 2) / 512, 1 - (q[1] + d / 2) / 512);
    if (!t) return null;
    // axes du cadran dans le monde : x de l'atlas = +u, y de l'atlas (vers le bas) = −v
    const ex = t.Pu.clone().divideScalar(512), ey = t.Pv.clone().divideScalar(-512);
    const r = (d / 2) * ex.length();
    const X = ex.clone().normalize(), Y = ey.clone().normalize(), Z = new THREE.Vector3().crossVectors(X, Y).normalize();
    const pivot = new THREE.Group();
    pivot.matrixAutoUpdate = false;
    pivot.matrix.makeBasis(X, Y, Z).setPosition(t.p);
    const m = new THREE.Mesh(geoAiguille(r), matAig);
    m.matrixAutoUpdate = false;
    pivot.add(m);
    objet.add(pivot);
    return { m, val: 0, centre: t.p, r, Z, pivot };
  });
  // les aiguilles fixes du modèle de la console (maillages noir et rouge) sont retirées : triangles au ras du cadran
  const surCadran = (c) => aiguilles.some((a) => a && c.distanceTo(a.centre) < a.r * 0.9);
  for (const o of [noir, rouge]) if (o) retirerTriangles(o, surCadran);
  // Boîtiers chromés des cadrans : prismes à 8 à 12 pans dans le modèle de la console (côtés droits visibles) ;
  // remplacés par des boîtiers tournés, ronds et lisses (lunette arrondie à l'avant, corps cylindrique, fond), de même
  // diamètre et de même profondeur (relevés sur le maillage : lunette à 1,07 r, corps jusqu'à 0,68 r derrière le cadran).
  if (chrome) {
    const _d = new THREE.Vector3();
    retirerTriangles(chrome, (c) => aiguilles.some((a) => {
      if (!a) return false;
      _d.subVectors(c, a.centre);
      const ax = _d.dot(a.Z), rad = Math.sqrt(Math.max(0, _d.lengthSq() - ax * ax));
      return rad < a.r * 1.3 && ax > -0.012 && ax < a.r * 0.8;
    }));
    // profil (rayon, profondeur) en fractions du rayon du cadran ; profondeur négative = devant le cadran
    const PROFIL = [[0.95, 0.01], [0.965, -0.045], [1.0, -0.075], [1.05, -0.08], [1.095, -0.06], [1.115, -0.02], [1.11, 0.03],
      [1.075, 0.08], [1.07, 0.6], [1.04, 0.67], [0.6, 0.69], [0.05, 0.69]];
    for (const a of aiguilles) {
      if (!a) continue;
      const g = new THREE.LatheGeometry(PROFIL.map(([r, z]) => new THREE.Vector2(r * a.r, z * a.r)), 72).rotateX(Math.PI / 2);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, chrome.material);
      m.castShadow = true; m.receiveShadow = true;
      a.pivot.add(m);
    }
  }
  // … et celles que la visite avait posées (groupe arrêté, à zéro), fondues dans le boîtier : texture de la pastille noire
  const UVb = boitier.geometry.attributes.uv;
  retirerTriangles(boitier, surCadran, (i) => { const u = UVb.getX(i) * 512, y = (1 - UVb.getY(i)) * 512; return u > 478 && u < 508 && y > 318 && y < 344; });
  // ---- boutons et voyants ronds à la place des pièces à facettes du modèle exporté (repère : centre de la face)
  const commandes = commandesConsole({
    repere: pointUV(boitier, 192 / 512, 1 - 248 / 512),
    mailles: { boitier, noir, rouge, chrome, jaune, lampe },
  });
  if (commandes) objet.add(commandes.objet);
  // dans le repère du cadran, y vers le bas : l'aiguille à la fraction f fait l'angle 135° + 270° f (sens horaire à l'écran)
  const poserAiguille = (a) => { a.m.matrix.makeRotationZ(((135 + 270 * a.val) * PI) / 180); a.m.matrixWorldNeedsUpdate = true; };
  aiguilles.forEach((a) => a && poserAiguille(a));

  // ---- boutons de réglage : triangles du maillage noir en saillie du panneau du bas, autour de chaque axe
  // (centres relevés sur le maillage : panneau vertical en x ≈ −3,80, face vers −X)
  const BOUTONS = [
    { id: 'manometre', y: 1.222, z: 1.580 }, { id: 'vissage', y: 1.224, z: 1.700 },
    { id: 'couple', y: 1.224, z: 1.812 }, { id: 'avanceRapide', y: 1.224, z: 1.930 }, { id: 'avanceLente', y: 1.138, z: 1.900 },
  ];
  const boutons = {};
  if (noir) {
    const G = noir.geometry, P = G.attributes.position, Nn = G.attributes.normal, I = G.index;
    const n = I ? I.count : P.count, id = (k) => (I ? I.getX(k) : k);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const garde = [], pris = BOUTONS.map(() => []);
    for (let k = 0; k < n; k += 3) {
      a.fromBufferAttribute(P, id(k)).applyMatrix4(noir.matrixWorld);
      b.fromBufferAttribute(P, id(k + 1)).applyMatrix4(noir.matrixWorld);
      c.fromBufferAttribute(P, id(k + 2)).applyMatrix4(noir.matrixWorld);
      a.add(b).add(c).multiplyScalar(1 / 3);
      let j = -1;
      if (a.x < -3.80 && a.x > -3.88) j = BOUTONS.findIndex((B) => Math.hypot(a.y - B.y, a.z - B.z) < 0.028);
      (j < 0 ? garde : pris[j]).push(id(k), id(k + 1), id(k + 2));
    }
    if (I && garde.length < n) {
      G.setIndex(garde);
      const N3 = new THREE.Matrix3().getNormalMatrix(noir.matrixWorld), v = new THREE.Vector3();
      BOUTONS.forEach((B, j) => {
        const t = pris[j];
        if (!t.length) return;
        const bb = new THREE.Box3();
        for (const i of t) bb.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(noir.matrixWorld));
        const centre = bb.getCenter(new THREE.Vector3());
        const p = [], nn = [];
        for (const i of t) {
          v.fromBufferAttribute(P, i).applyMatrix4(noir.matrixWorld).sub(centre); p.push(v.x, v.y, v.z);
          v.fromBufferAttribute(Nn, i).applyMatrix3(N3).normalize(); nn.push(v.x, v.y, v.z);
        }
        let gg = new THREE.BufferGeometry();
        gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        gg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
        // le bouton moleté exporté n'a plus que quelques pans : refait à 22 dents et chapeau bombé (visite, molete()),
        // au diamètre et à la longueur relevés (axe X, panneau vertical)
        const sz = bb.getSize(new THREE.Vector3()), dia = Math.max(sz.y, sz.z);
        if (sz.x > 0.015 && sz.x < 0.08 && dia > 0.02 && dia < 0.06 && Math.abs(sz.y - sz.z) < 0.25 * dia) { gg.dispose(); gg = geoMolette(dia / 2, sz.x); }
        const pivot = new THREE.Group();
        pivot.position.copy(centre);
        const me = new THREE.Mesh(gg, noir.material);
        me.castShadow = noir.castShadow; me.receiveShadow = true;
        pivot.add(me);
        objet.add(pivot);
        boutons[B.id] = { pivot, angle: 0, cible: 0, vu: -1e9 };
      });
    }
  }

  // ---- leviers des distributeurs et manette du dessus
  const leviers = sortirLeviers(objet, noir, acier);

  // ---- mise à jour : pressions (psi) visées, aiguilles amorties (montée vive, descente plus lente, comme un manomètre
  // à bain de glycérine) ; boutons tournés vers leur angle de réglage (un quart de tour en une seconde au plus)
  const T_MAIN = 0.45; // temps que la main du foreur met pour arriver au bouton (s, valeur non validée)
  let horloge = 0, actif = null, main = 0;
  const vivante = {
    objet,
    boutons: Object.keys(boutons),
    /** Leviers sortis du maillage et animés : { id: nombre de triangles } (essais). */
    leviers: Object.fromEntries(Object.entries(leviers).filter(([, B]) => B.pivot).map(([id, B]) => [id, B.triangles])),
    /** Centre du pommeau d'un levier (monde), à jour à chaque image : toujours le même objet, à copier si on le garde.
     *  Position fixe si le levier est resté dans le maillage ; null si l'id est inconnu. */
    positionLevier: (id) => leviers[id]?.pos ?? null,
    /** Bouton tourné le plus récemment (pour la main du foreur) : { id, position (monde), age : s depuis son dernier
     *  mouvement } ou null. */
    dernierBouton() {
      let d = null;
      for (const [id, B] of Object.entries(boutons)) if (!d || B.vu > d.B.vu) d = { id, B };
      return d && { id: d.id, position: d.B.pivot.position, age: horloge - d.B.vu };
    },
    /** Allume ou éteint un voyant du boîtier qui a sa lumière (« powerOn », « permissive »). */
    voyant: (id, allume) => commandes?.voyant(id, allume),
    /** Position (monde) d'un bouton de réglage, ou null. */
    positionBouton: (id) => boutons[id]?.pivot.position ?? null,
    maj(dt, etat) {
      if (!etat) return;
      horloge += dt;
      aiguilles.forEach((a, k) => {
        if (!a) return;
        const cible = Math.max(0, Math.min(1.02, (etat.psi[k] || 0) / CADRANS[k].max));
        const e = cible - a.val;
        if (Math.abs(e) < 1e-4) return;
        a.val += e * (1 - Math.exp(-dt / (e > 0 ? 0.25 : 0.6)));
        poserAiguille(a);
      });
      // leviers : chacun va vers sa consigne (absente : neutre)
      for (const [k, B] of Object.entries(leviers)) {
        if (!B.pivot) continue;
        const e = Math.max(-1, Math.min(1, etat.leviers?.[k] || 0)) - B.val;
        if (!e) continue;
        B.val += Math.abs(e) < 1e-3 ? e : e * (1 - Math.exp(-dt / T_LEVIER));
        poserLevier(B);
      }
      // un bouton à la fois (une seule main) : la main y va (T_MAIN), puis il tourne ; les autres attendent leur tour
      if (!actif) {
        for (const [k, B] of Object.entries(boutons)) if (Math.abs((etat.boutons?.[k] ?? 0) - B.angle) >= 1e-4) { actif = k; main = 0; break; }
      }
      if (actif) {
        const B = boutons[actif], cible = etat.boutons?.[actif] ?? 0, reste = cible - B.angle;
        B.vu = horloge;
        main += dt;
        if (Math.abs(reste) < 1e-4) actif = null;
        else if (main > T_MAIN) {
          B.angle += Math.sign(reste) * Math.min(Math.abs(reste), dt * (PI / 2));
          B.pivot.rotation.x = -B.angle; // vu de face (vers +X), sens horaire = vers la droite
        }
      }
    },
  };
  objet.userData.console = vivante; // accès pour les essais (page : window.__sim)
  return vivante;
}
