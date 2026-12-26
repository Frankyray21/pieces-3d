// STM-1500 réelles (lot 6) : ce qui court le long du mât incliné, commun aux unités (câble du treuil, glissières polies).
// Cotes en mm : repère du treuil (P042) ou du mât au repos (P013, P017), posés par outilsPose() de stm.js.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { outilsPose, k } from './stm.js';

const T0 = [546, 245], A0 = (40.9 * Math.PI) / 180;      // tambour ; capot relevé (treuil.js)
const FENTE = [352, 122], RT = 149.2;                    // sortie du guide-câble (repère du capot), rayon du câble sur le tambour
const REAS = [[4090, 580], [4310, 1055]], RG = 92.4;     // réas de la poulie (page 1.7), rayon du câble au fond de gorge
const ROULEAU = [2468, 1175], RR = 30.5;                 // rouleau du guide de tiges (page 1.6)

/** Point (mm) du treuil posé : pose.treuil, et retourne : treuil tourné d'un demi-tour dans le traîneau. */
export const pointTreuil = (pose, [x, y, z = 0], retourne = pose.retourne) => [1172 + (pose.treuil || 0) + (retourne ? 813 - x : x), 57 + y, retourne ? -z : z];

/** Pour retouche('4', o) : retourne le treuil d'un demi-tour dans le traîneau, autour du milieu de son bâti. */
export function retournerTreuil(o) {
  const t = o.children[0];
  t.rotation.y = Math.PI; t.position.x += 0.813;
  return o;
}
/** Pour retouche('4', o) : treuil à mécanique inversée (UM-032-100A_L, page 8.0), volant et transmission du côté −Z. */
export function mecaniqueInversee(o) { o.children[0].scale.z = -1; return o; }
/** Pour retouche('4', o) : ôte le bout de câble dessiné avec le tambour ; cableTreuil() pose le câble entier. */
export function sansBoutDeCable(o) {
  o.traverse((q) => {
    if (q.userData.partRef !== '9' || q.userData.boutOte) return;
    let v = false; q.traverse((m) => { if (m.isMesh && /steel/.test(m.material.name || '')) v = true; }); if (!v) return;
    q.userData.boutOte = true;
    q.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(q.matrixWorld).invert(), M = new THREE.Matrix4(), p = new THREE.Vector3();
    q.traverse((m) => {
      if (!m.isMesh || /^black(-cordon)?$/.test(m.material.name)) return;
      M.multiplyMatrices(inv, m.matrixWorld);
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), P = g.attributes.position, garde = [];
      for (let i = 0; i < P.count; i += 3) {
        let loin = true;
        for (let j = 0; j < 3; j++) { p.fromBufferAttribute(P, i + j).applyMatrix4(M); const r = Math.hypot(p.x / k - T0[0], p.y / k - T0[1]); if (r < 146.6 || Math.abs(p.z) > 0.09) loin = false; }
        if (!loin) garde.push(i, i + 1, i + 2);
      }
      if (garde.length === P.count) return;
      for (const [nom, a] of Object.entries(g.attributes)) {
        const s = a.itemSize, A = new a.array.constructor(garde.length * s);
        garde.forEach((i, n) => { for (let c = 0; c < s; c++) A[n * s + c] = a.array[i * s + c]; });
        g.setAttribute(nom, new THREE.BufferAttribute(A, s, a.normalized));
      }
      g.clearGroups(); g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g;
    });
  });
  return o;
}

/** Tube de rayon r (m) le long d'une ligne de points serrés dans les courbes (droites exactes). */
export function filin(pts, r, matiere, radial = 7) {
  const P = pts.map((p) => new THREE.Vector3(...p)).filter((p, i, l) => !i || p.distanceTo(l[i - 1]) > 1e-5), n = P.length;
  const T = P.map((_, i) => P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  let N = Math.abs(T[0].z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const pos = [], nor = [], idx = [];
  for (let i = 0; i < n; i++) {
    N = N.clone().addScaledVector(T[i], -N.dot(T[i])).normalize();
    const B = T[i].clone().cross(N);
    for (let j = 0; j < radial; j++) { const a = (j / radial) * 2 * Math.PI, d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); pos.push(...P[i].clone().addScaledVector(d, r).toArray()); nor.push(...d.toArray()); }
    if (i) for (let j = 0; j < radial; j++) { const a = (i - 1) * radial + j, b = (i - 1) * radial + ((j + 1) % radial); idx.push(a, b, a + radial, b, b + radial, a + radial); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, typeof matiere === 'string' ? mat(matiere) : matiere);
  m.userData.noEdges = true;
  return m;
}

/** Fil tendu entre deux points, autour de poulies { c, r, s } : s = 1 poulie à gauche du fil, −1 à droite. Points (mm, plan XY). */
function tendre(A, poulies, B) {
  const n = [{ c: A, r: 0, s: 1 }, ...poulies, { c: B, r: 0, s: 1 }];
  const droite = (a, b) => {
    // Tangente commune : angle u du fil, tel que le centre soit à r·s de lui, des deux côtés.
    const dx = b.c[0] - a.c[0], dy = b.c[1] - a.c[1], D = Math.hypot(dx, dy), ra = a.r * a.s, rb = b.r * b.s;
    const u = Math.atan2(dy, dx) - Math.asin((ra - rb) / D) * -1, q = (o, R) => [o.c[0] + R * Math.sin(u), o.c[1] - R * Math.cos(u)];
    return { u, a: q(a, ra), b: q(b, rb) };
  };
  const seg = n.slice(1).map((b, i) => droite(n[i], b)), out = [seg[0].a];
  for (let i = 1; i < seg.length; i++) {
    const p = n[i]; let t = seg[i].u - seg[i - 1].u; t = Math.atan2(Math.sin(t), Math.cos(t));
    const m = Math.max(1, Math.ceil(Math.abs(t) / 0.12));
    for (let j = 0; j <= m; j++) { const u = seg[i - 1].u + (t * j) / m, R = p.r * p.s; out.push([p.c[0] + R * Math.sin(u), p.c[1] - R * Math.cos(u)]); }
  }
  out.push(seg.at(-1).b);
  return out;
}

/**
 * Câble du treuil posé : tambour, guide-câble, réa du bas (si le câble y touche), réa du haut, puis le long du mât.
 *   retourne   treuil retourné (retournerTreuil) ;
 *   fin        [x, y] du mât (mm) où le câble finit (raccord du tube carottier, axe de la broche y = 1 235 par défaut) ;
 *   rouleau    true : le câble passe sur le rouleau du guide de tiges avant de finir ;
 *   vers       [x, y, z] (mm, repère de la foreuse) : autre point de sortie du câble que le tambour.
 * À poser avec sansBoutDeCable(o) dans retouche('4', o). Rend le groupe du câble, repère de la foreuse (m).
 */
export function cableTreuil(pose, { retourne = pose.retourne, fin = [1700, 1235], rouleau = false, vers = null, r = 0.0032, matiere = 'steel' } = {}) {
  const O = outilsPose(pose), dx = O.p.rallonge ? 0 : -1406, sens = retourne ? -1 : 1;
  const F = O.mat(fin), reas = REAS.map(([x, y]) => ({ c: O.mat([x + dx, y]).slice(0, 2), r: RG, s: 1 }));
  const sortie = [T0[0] + FENTE[0] * Math.cos(A0) - FENTE[1] * Math.sin(A0), T0[1] + FENTE[0] * Math.sin(A0) + FENTE[1] * Math.cos(A0)];
  const S0 = vers || pointTreuil(pose, sortie, retourne);
  // Le réa du bas ne sert que si le fil tendu du treuil au réa du haut le traverse.
  const [b, h] = reas, d = [h.c[0] + RG - S0[0], h.c[1] - S0[1]], L = Math.hypot(...d), ecart = ((b.c[0] - S0[0]) * d[1] - (b.c[1] - S0[1]) * d[0]) / L;
  const poulies = [...(ecart > -RG ? [b] : []), h];
  if (rouleau) poulies.push({ c: O.mat(ROULEAU).slice(0, 2), r: RR, s: 1 });
  const haut = tendre(S0, poulies, F).map(([x, y]) => [x * k, y * k, 0]);
  let bas = [];
  if (!vers) {
    // Du dessus du tambour au guide-câble (repère du capot) ; petite courbe au rouleau.
    const c = Math.hypot(...FENTE), f = Math.atan2(FENTE[1], FENTE[0]) + Math.acos(RT / c), l = [];
    for (let i = 0; i <= 12; i++) { const a = f + 1.1 * (1 - i / 12) + A0; l.push([T0[0] + RT * Math.cos(a), T0[1] + RT * Math.sin(a)]); }
    bas = l.map((p, i) => { const q = pointTreuil(pose, p, retourne); return [q[0] * k, q[1] * k, sens * 0.03 * (1 - i / 12)]; });
  }
  // Arrondi du coude au guide-câble.
  const V = (p) => new THREE.Vector3(...p), S = V([S0[0] * k, S0[1] * k, 0]), pts = [...bas];
  if (bas.length) {
    const u = V(bas.at(-1)).sub(S).normalize().multiplyScalar(0.02).add(S), w = V(haut[1]).sub(S).normalize().multiplyScalar(0.02).add(S);
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(u.clone().multiplyScalar((1 - t) ** 2).addScaledVector(S, 2 * t * (1 - t)).addScaledVector(w, t * t).toArray()); }
  } else pts.push(haut[0]);
  const g = new THREE.Group();
  g.add(filin([...pts, ...haut.slice(1)], r, matiere));
  return g;
}

/**
 * Glissières en V de la poutre polies à nu par la table : peau d'acier sur les deux pentes de chaque rail, posée.
 * claire, grasse : matières des côtés +Z et −Z (l'inverse : échange) ; x0, x1 : longueur usée (mm, repère du mât).
 */
export function glissieresPolies(pose, { claire = 'steel', grasse = 'darkSteel', x0 = -385, x1 = 2214, echange = false } = {}) {
  const O = outilsPose(pose), g = new THREE.Group();
  for (const s of [-1, 1]) {
    const pos = [], nor = [], idx = [], n = 26, e = 0.6;
    // Pente haute, nez, pente basse ; marge aux bords, où la graisse reste.
    for (const [a, b, d] of [[[236.5, 962.5], [267, 932], [0.707, 0.707]], [[268, 930.6], [268, 927.4], [1, 0]], [[267, 926], [237, 896], [0.707, -0.707]]]) {
      const o = pos.length / 3, D = O.dir([0, d[1], s * d[0]]);
      for (let i = 0; i <= n; i++) for (const q of [a, b]) {
        const w = q === b && a[1] - b[1] < 5 ? 0 : 1.6 * Math.sin(i * 2.3 + q[1]) * (q === a ? 1 : -0.3), P = O.mat([x0 + ((x1 - x0) * i) / n, q[1] + d[1] * e + w * -Math.abs(d[1]) * 0.5, s * (q[0] + d[0] * e + w * 0.35)]);
        pos.push(...P.map((v) => v * k)); nor.push(...D);
      }
      for (let i = 0; i < n; i++) { const j = o + 2 * i; idx.push(...(s > 0 ? [j, j + 1, j + 2, j + 1, j + 3, j + 2] : [j, j + 2, j + 1, j + 1, j + 2, j + 3])); }
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setIndex(idx);
    const q = (s > 0) !== echange ? claire : grasse, m = new THREE.Mesh(G, typeof q === 'string' ? mat(q) : q);
    m.userData.noEdges = true;
    g.add(m);
  }
  return g;
}
