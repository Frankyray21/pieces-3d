// Gaine de toile des faisceaux de l'unité 2912 (photos dessous-glissiere et vue-ensemble) : toile souple enfilée sur les
// boyaux, plissée dans les courbes, déchirée par endroits, serrée par de larges colliers d'acier rouillés. Et le tas de
// boyaux au sol : chaque boyau se pose vraiment sur ceux qu'il croise.
import * as THREE from 'three';
import { mat as matiere } from '../../viewer/materials.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
export const alea = (graine) => { let s = (graine * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const FAITES = {};
/** Matière de caoutchouc ou de toile : noir passé, gris de boue séchée. (« toile » : l'audit n'y cherche pas d'embouts.) */
export function matSouple(nom, base, couleur, rough = 0.86, deux = false) {
  return (FAITES[nom] ??= (() => { const m = matiere(base).clone(); m.name = nom; m.color.setHex(couleur); m.roughness = rough; if ('clearcoat' in m) m.clearcoat = 0; if (deux) m.side = THREE.DoubleSide; return m; })());
}

/** Bruit doux dans l'espace, 0 à 1 (moyenne 0,5). */
const hacher = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function nuage(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z), d = (t) => t * t * (3 - 2 * t), u = d(x - i), v = d(y - j), w = d(z - l), m = (a, b, t) => a + (b - a) * t, q = (b, c) => m(hacher(i, j + b, l + c), hacher(i + 1, j + b, l + c), u);
  return m(m(q(0, 0), q(1, 0), v), m(q(0, 1), q(1, 1), v), w);
}
const TEINTES = new WeakMap();
/** Boue claire séchée sur un boyau ou une toile, par sommet : plaques inégales, plus fortes près du plancher et sur le dessus. */
export function boueux(m, graine = 1, force = 1) {
  const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, C = new Float32Array(P.count * 3), base = m.material.color, dep = g.attributes.color;
  const lim = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, B = [0.42, 0.40, 0.365], K = [base.r, base.g, base.b];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), bas = 1 - lim(0.05, 0.75, y), n = nuage(x * 5 + graine * 3.7, y * 5, z * 5) * 0.55 + nuage(x * 17, y * 17 + graine, z * 17) * 0.3 + nuage(x * 45, y * 45, z * 45 + graine) * 0.15;
    const b = force * (0.95 * lim(0.51, 0.68, n + 0.09 * bas + 0.05 * Math.max(0, N.getY(i)) - 0.085) + 0.05), gras = 0.65 + 0.6 * nuage(x * 9 + 40, y * 9, z * 9 + graine);
    for (let k = 0; k < 3; k++) C[i * 3 + k] = (gras * (1 - b) + (B[k] / Math.max(0.01, K[k])) * b) * (dep ? dep.getX(i) : 1);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  if (!TEINTES.has(m.material)) TEINTES.set(m.material, Object.assign(m.material.clone(), { name: m.material.name, vertexColors: true }));
  m.material = TEINTES.get(m.material); return m;
}

/** Repères transportés le long d'une courbe : en(s) rend { p, t, u, v } à l'abscisse s (m). */
export function rail(points, pas = 0.012) {
  const c = new THREE.CatmullRomCurve3(points.map(V), false, 'centripetal'); c.arcLengthDivisions = Math.max(300, points.length * 6);
  const L = c.getLength(), n = Math.max(12, Math.round(L / pas)), R = [];
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), a = R.at(-1);
    let u = a ? a.u.clone().addScaledVector(t, -a.u.dot(t)) : new THREE.Vector3(0, 1, 0).addScaledVector(t, -t.y);
    if (u.lengthSq() < 1e-4) u = new THREE.Vector3(0, 0, 1).addScaledVector(t, -t.z);
    u.normalize(); R.push({ p, t, u, v: t.clone().cross(u) });
  }
  const en = (s) => { const x = Math.min(n - 1e-6, Math.max(0, (s / L) * n)), i = Math.floor(x), f = x - i, m = (k) => R[i][k].clone().lerp(R[i + 1][k], f); return { p: m('p'), t: m('t').normalize(), u: m('u').normalize(), v: m('v').normalize() }; };
  return { L, en };
}

/** Bruit lisse à deux variables (le long, autour), périodique autour. */
function bruit(graine) {
  const r = alea(graine), o = Array.from({ length: 7 }, (_, i) => [3 + i * 4.3 + r() * 5, (i % 4) + 1, r() * 6.3, r() * 6.3, 1 / (1 + i * 0.35)]);
  return (s, a) => o.reduce((x, [f, k, p, q, w]) => x + w * Math.sin(s * f + p + 0.8 * Math.sin(a * k + q)) * Math.cos(a * k + q * 1.7), 0) / 3;
}

/**
 * Toile enfilée sur un trajet, de s0 à s1 (m), rayon R. plis : relief ; trous : [[s, angle, demi-longueur, demi-largeur]]
 * section(s, a) : rayon propre au paquet enveloppé (m), au lieu de R ; plat : écrasement au sol (0 à 1).
 * déchirures en amande aux bords relevés. Les plis se forment dans le creux des courbes, le dessous s'affaisse.
 */
export function manchon(voie, R, s0, s1, { graine = 1, plis = 0.05, trous = [], mat, radial = 18, pas = 0.014, section = null, plat = 0, boue = 0.8 } = {}) {
  const n = Math.max(4, Math.round((s1 - s0) / pas)), b = bruit(graine), P = [], F = [], K = [], bas = new THREE.Vector3(0, -1, 0), d = new THREE.Vector3(), H = [];
  const trou = (s, a) => trous.reduce((m, [c, q, l, w]) => { const x = (s - c) / l, y = Math.atan2(Math.sin(a - q), Math.cos(a - q)) / (w * Math.sqrt(Math.max(0.03, 1 - x * x))); return Math.abs(x) >= 1 ? m : Math.min(m, Math.abs(y) + 0.22 * b(s * 9, 0.7) + 0.16 * Math.sin(s * 143 + q) + 0.1 * Math.sin(s * 331 + 2 * q)); }, 9);
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n, q = voie.en(s), q2 = voie.en(Math.min(voie.L, s + 0.05)), k = q2.t.clone().sub(q.t).multiplyScalar(20), courbe = k.length();   // 1/m
    const bout = Math.min(1, Math.min(s - s0, s1 - s) / 0.05);
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * 2 * Math.PI; d.copy(q.u).multiplyScalar(Math.cos(a)).addScaledVector(q.v, Math.sin(a));
      const creux = courbe > 0.05 ? Math.max(0, d.dot(k) / courbe) : 0, e = trou(s, a), rel = e < 1.7 ? (1.7 - Math.max(1, e)) * 0.16 : 0;
      const pli = plis * b(s, a), ride = creux * Math.min(0.12, courbe * 0.03) * Math.sin(s * 210 + 1.4 * b(s * 2, a) * 3); K.push(...Array(3).fill(Math.max(0.35, 0.95 + pli * 5 + ride * 4)));
      const aplat = 1 - plat * d.y * d.y + plat * 0.7 * (1 - d.y * d.y);
      const r = (section ? section(s, a, q) : R) * aplat * (1 + pli + 0.05 * Math.max(0, d.dot(bas)) + ride - 0.05 * (1 - bout) + rel);
      H.push(e); P.push(q.p.x + d.x * r, q.p.y + d.y * r, q.p.z + d.z * r);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < radial; j++) {
    const A = i * radial + j, B = i * radial + ((j + 1) % radial), C = A + radial, D = B + radial;
    // Bord de déchirure net : les triangles sont coupés sur la ligne du trou, pas en marches d'escalier.
    for (const T of [[A, B, C], [B, D, C]]) {
      if (T.every((k) => H[k] >= 1)) { F.push(...T); continue; }
      const l = [];
      T.forEach((k, i) => { const m = T[(i + 1) % 3]; if (H[k] >= 1) l.push(k); if ((H[k] >= 1) !== (H[m] >= 1)) { const f = Math.min(0.98, Math.max(0.02, (1 - H[k]) / (H[m] - H[k]))); for (const t of [P, K]) for (let c = 0; c < 3; c++) t.push(t[k * 3 + c] * (1 - f) + t[m * 3 + c] * f); l.push(P.length / 3 - 1); } });
      for (let i = 1; i + 1 < l.length; i++) F.push(l[0], l[i], l[i + 1]);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(F); g.computeVertexNormals();
  const o = boueux(new THREE.Mesh(g, mat), graine, boue); o.userData.noEdges = true; return o;
}

/** Large collier d'acier fermé autour du faisceau, lâche : il pend un peu et se met de travers. */
export function collier(voie, s, R, { larg = 0.05, ep = 0.0035, jeu = 0.004, biais = 0.12, mat }) {
  const q = voie.en(s), N = 40, r0 = R + jeu, r1 = r0 + ep, prof = [[r0, -larg / 2], [r1, -larg / 2], [r1, larg / 2], [r0, larg / 2]];
  const g = new THREE.LatheGeometry([...prof, prof[0]].map(([a, y]) => new THREE.Vector2(a, y)), N).toNonIndexed(); g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat), w = new THREE.Group(); w.add(o);
  // Oreilles et boulon de serrage.
  const oreille = new THREE.Mesh(new THREE.BoxGeometry(0.02, larg * 0.9, 0.016).toNonIndexed(), mat); oreille.position.set(r1 + 0.007, 0, 0); w.add(oreille);
  const bas = new THREE.Vector3(0, -1, 0).addScaledVector(q.t, q.t.y); if (bas.lengthSq() > 1e-3) bas.normalize();
  w.position.copy(q.p).addScaledVector(bas, jeu * 0.8);
  w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.t.clone().addScaledVector(q.v, biais).normalize());
  return w;
}

/**
 * Pose des boyaux au sol, dans l'ordre : chaque brin repose sur le plancher ou sur les brins déjà posés (et sur
 * lui-même), et monte en pente douce avant un croisement. brins : [{ xz: [[x, z], …], r }] ; rend les points [x, y, z].
 */
export function tasser(brins, { pas = 0.045, sol = 0 } = {}) {
  const pose = [], CASE = 0.1, cle = (x, z) => `${Math.floor(x / CASE)},${Math.floor(z / CASE)}`, grille = new Map();
  return brins.map(({ xz, r }, b) => {
    const c = new THREE.CatmullRomCurve3(xz.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); c.arcLengthDivisions = 600;
    const L = c.getLength(), n = Math.round(L / pas), q = c.getSpacedPoints(n), h = new Float64Array(n + 1).fill(sol + r + 0.001);
    const poser = (i) => {
      const [x, z] = [q[i].x, q[i].z], k = Math.floor(x / CASE), l = Math.floor(z / CASE); let y = h[i];
      for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) for (const o of grille.get(`${k + a},${l + e}`) || []) {
        if (o.b === b && Math.abs(o.i - i) < 8) continue;
        const D = o.r + r + 0.001, d2 = (o.x - x) ** 2 + (o.z - z) ** 2;
        if (d2 < D * D) y = Math.max(y, o.y + Math.sqrt(D * D - d2));
      }
      return y;
    };
    // Les croisements d'un brin avec lui-même : on avance dans le sens du boyau, ce qui est posé sert d'appui.
    for (let i = 0; i <= n; i++) {
      h[i] = poser(i);
      const o = { b, i, x: q[i].x, z: q[i].z, y: h[i], r }, k = cle(o.x, o.z);
      if (!grille.has(k)) grille.set(k, []); grille.get(k).push(o); pose.push(o); q[i].o = o;
    }
    // Pente douce de part et d'autre des appuis.
    const f = (d) => (d < 0.12 ? d * d * 1.1 : 0.0158 + (d - 0.12) * 0.264), m = Float64Array.from(h);
    for (let i = 0; i <= n; i++) for (let j = -9; j <= 9; j++) if (h[i + j] !== undefined) m[i] = Math.max(m[i], h[i + j] - f(Math.abs(j) * pas));
    for (let i = 0; i <= n; i++) q[i].o.y = m[i];
    return q.map((p, i) => new THREE.Vector3(p.x, m[i], p.z));
  });
}
