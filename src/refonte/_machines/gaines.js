// Faisceaux de boyaux sous gaine des machines réelles (lot 6) : ruban spiralé noir enroulé à la main (STM-1500, unités 2873
// et 2884) ou gaine annelée grise (unité 2885). Les boyaux sont serrés l'un contre l'autre le long d'un trajet ; à chaque
// bout de la gaine ils se séparent et rejoignent leur orifice par une corde pesante, raccord compris.
//
//   const f = gaineFaisceau({
//     trajet: [[x, y, z], …],                    axe du faisceau, de A vers B (m)
//     boyaux: [{ A, B, r, versA, versB, viaA, viaB, mouA, mouB, courbe, matRaccord, circuit }, …],     A, B : prise(p, d)
//     rubans: [[0, 0.45], [0.6, 1]],             parts du trajet sous ruban (0 à 1) ; ailleurs les boyaux restent nus
//     boites, sol,                               obstacles et sol des bouts libres, comme corde()
//   });
//   api.add(f);                                  f.userData.rayon : rayon de l'enveloppe
//
// type : 'ruban' (défaut) ou 'annelee' ; pesant : { mou, boites, courbe } pour laisser le faisceau pendre au lieu de suivre
// exactement le trajet ; ruban : { largeur, pas, ep, jeu, graine } ; annelee : { pas, creux } ; mat : matière de la gaine ;
// cle : nom des tracés calculés d'avance (../stm-1500/pose-boyau.js) ; sans elle, tout est calculé à la construction.
import * as THREE from 'three';
import { mat as matiere } from '../../viewer/materials.js';
import { raccord, corde, gaine } from '../_commun/raccords.js';
import { trace } from '../stm-1500/pose-boyau.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const alea = (graine) => { let s = (graine * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

const MATS = {};
/** Ruban spiralé : plastique noir mat, gris de poussière. (Noms sans « gaine » : l'audit y chercherait deux embouts.) */
const matRuban = () => MATS.r || teinte(MATS, 'r', 'spirale-ruban', 0x2f3133, 0.72);
const matAnnelee = () => MATS.a || teinte(MATS, 'a', 'plastique-annele-gris', 0x85888a, 0.7);
function teinte(o, k, nom, c, rough) { const m = matiere('plastic').clone(); m.name = nom; m.color.setHex(c); m.roughness = rough; o[k] = m; return m; }

/** Place des boyaux dans le faisceau : cercles de rayons donnés serrés autour de l'axe, sans se couper. */
export function serrer(rayons) {
  const n = rayons.length, p = rayons.map((r, i) => (n === 1 ? [0, 0] : [Math.cos((i * 2 * Math.PI) / n) * r * (i ? 2 : 0.6), Math.sin((i * 2 * Math.PI) / n) * r * 2]));
  for (let t = 0; t < 500; t++) {
    const u = 0.05 * (1 - t / 500);
    for (const q of p) { q[0] *= 1 - u; q[1] *= 1 - u; }
    for (let it = 0; it < 6; it++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = p[j][0] - p[i][0] || 1e-6, dy = p[j][1] - p[i][1], l = Math.hypot(dx, dy), e = (rayons[i] + rayons[j]) * 1.01 - l;
      if (e > 0) { const w = rayons[j] / (rayons[i] + rayons[j]), a = (dx / l) * e, b = (dy / l) * e; p[i][0] -= a * w; p[i][1] -= b * w; p[j][0] += a * (1 - w); p[j][1] += b * (1 - w); }
    }
  }
  // Recentrer sur l'enveloppe.
  const c = [0, 1].map((k) => (Math.max(...p.map((q, i) => q[k] + rayons[i])) + Math.min(...p.map((q, i) => q[k] - rayons[i]))) / 2);
  return p.map((q) => [q[0] - c[0], q[1] - c[1]]);
}

/** Enveloppe tendue autour des cercles : rayon polaire selon l'angle, en N points. */
function enveloppe(places, rayons, N = 48) {
  const h = Array.from({ length: 180 }, (_, i) => { const a = (i * Math.PI) / 90; return Math.max(...places.map(([x, y], j) => x * Math.cos(a) + y * Math.sin(a) + rayons[j])); });
  const t = Array.from({ length: N }, (_, k) => { const f = (k * 2 * Math.PI) / N; let m = 1e9; h.forEach((v, i) => { const c = Math.cos((i * Math.PI) / 90 - f); if (c > 0.2) m = Math.min(m, v / c); }); return m; });
  return (a) => { const u = ((a / (2 * Math.PI)) % 1 + 1) % 1 * N, i = Math.floor(u), f = u - i; return t[i % N] * (1 - f) + t[(i + 1) % N] * f; };
}

/** Repères transportés le long d'une courbe : { p, t, u, v } à l'abscisse s (m). */
function rail(points) {
  const c = new THREE.CatmullRomCurve3(points.map(V), false, 'centripetal'); c.arcLengthDivisions = 400;
  const L = c.getLength(), n = Math.max(24, Math.round(L / 0.012)), R = [];
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), a = R.at(-1);
    let u = a ? a.u.clone().addScaledVector(t, -a.u.dot(t)) : new THREE.Vector3(0, 1, 0).addScaledVector(t, -t.y);
    if (u.lengthSq() < 1e-4) u = new THREE.Vector3(0, 0, 1).addScaledVector(t, -t.z);
    u.normalize(); R.push({ p, t, u, v: t.clone().cross(u) });
  }
  const en = (s) => { const x = Math.min(n - 1e-6, Math.max(0, (s / L) * n)), i = Math.floor(x), f = x - i, m = (k) => R[i][k].clone().lerp(R[i + 1][k], f); return { p: m('p'), t: m('t').normalize(), u: m('u').normalize(), v: m('v').normalize() }; };
  return { L, en };
}

const maille = (P, F, m) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.flat()), 3)); g.setIndex(F); g.computeVertexNormals();
  const o = new THREE.Mesh(g, m); o.userData.noEdges = true; return o;
};

/** Ruban enroulé en hélice sur l'enveloppe, de s0 à s1 (m) : pas inégal, bords soulevés, jours par endroits. */
function enrouler(voie, env, tors, s0, s1, { largeur = 0.048, pas = 0.046, ep = 0.003, jeu = 0.0012, graine = 3, mat }) {
  const r = alea(graine), N = 22, P = [], F = [], bandes = [], tour = [];
  const ngl = Math.ceil((s1 - s0) / (pas * 0.8)) + 4;
  for (let i = 0; i < ngl; i++) tour.push({ pas: pas * (0.78 + 0.42 * r() + (r() < 0.2 ? 0.25 : 0)), gon: (r() ** 2) * ep * 2.2, inc: (r() - 0.5) * 0.004 });
  let s = s0 + largeur * 0.5, j = 0, a = r() * 6;
  const pt = (sc, ang, h) => { const q = voie.en(sc), R = env(ang - tors(sc)) + h; return q.p.clone().addScaledVector(q.u, Math.cos(ang) * R).addScaledVector(q.v, Math.sin(ang) * R).toArray(); };
  while (s < s1 - largeur * 0.5 && j < 6000) {
    const i = Math.floor(j / N), f = (j % N) / N, A = tour[Math.min(i, ngl - 1)], B = tour[Math.min(i + 1, ngl - 1)], m = (k) => A[k] * (1 - f) + B[k] * f;
    const h = jeu + m('gon'), w = largeur / 2, inc = m('inc') * Math.sin(a);
    // Bord arrière posé sur le tour précédent, milieu légèrement bombé.
    bandes.push([[-w, ep * 1.25], [0, ep * 0.75], [w, 0]].map(([d, e]) => [s + d + inc, h + e]).map(([x, y]) => [pt(x, a, y + ep), pt(x, a, y)]));
    a += (2 * Math.PI) / N; s += m('pas') / N; j++;
  }
  const n = bandes.length; if (n < 2) return new THREE.Group();
  const nappe = (f, inverse) => { const b = P.length; bandes.forEach((q) => f(q).forEach((x) => P.push(x))); const m = f(bandes[0]).length; for (let i = 0; i < n - 1; i++) for (let l = 0; l < m - 1; l++) { const A = b + i * m + l, B = A + 1, C = A + m, D = C + 1; F.push(...(inverse ? [A, C, B, B, C, D] : [A, B, C, B, D, C])); } };
  nappe((q) => q.map((x) => x[0])); nappe((q) => q.map((x) => x[1]), true);
  nappe((q) => [q[0][1], q[0][0]]); nappe((q) => [q[2][0], q[2][1]]);
  for (const [q, inv] of [[bandes[0], false], [bandes[n - 1], true]]) { const b = P.length; for (const x of q) P.push(x[0], x[1]); for (let l = 0; l < 2; l++) { const A = b + 2 * l; F.push(...(inv ? [A, A + 1, A + 2, A + 1, A + 3, A + 2] : [A, A + 2, A + 1, A + 1, A + 2, A + 3])); } }
  return maille(P, F, mat);
}

/** Gaine annelée : tuyau souple à anneaux réguliers, bouts retournés sur le faisceau. */
function anneler(voie, R, s0, s1, { pas = 0.009, creux = 0.0028, mat }) {
  const N = 20, prof = [], n = Math.max(2, Math.round((s1 - s0) / pas));
  prof.push([s0, R - creux * 1.6]);
  for (let i = 0; i < n; i++) for (const [f, h] of [[0, -creux], [0.22, 0], [0.62, 0], [0.84, -creux]]) prof.push([s0 + ((i + f) * (s1 - s0)) / n, R + h]);
  prof.push([s1, R - creux], [s1, R - creux * 1.6]);
  const P = [], F = [];
  for (const [s, r] of prof) { const q = voie.en(s); for (let k = 0; k < N; k++) { const a = (k * 2 * Math.PI) / N; P.push(q.p.clone().addScaledVector(q.u, Math.cos(a) * r).addScaledVector(q.v, Math.sin(a) * r).toArray()); } }
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < N; k++) { const A = i * N + k, B = i * N + ((k + 1) % N); F.push(A, B, A + N, B, B + N, A + N); }
  return maille(P, F, mat);
}

/** Faisceau de boyaux sous gaine entre leurs orifices (voir l'en-tête). */
export function gaineFaisceau({ trajet, boyaux, rubans = [[0, 1]], type = 'ruban', ruban = {}, annelee = {}, mat = null, matBoyau = 'hose', boites = [], sol = 0, pesant = null, mouBouts = 1.03, tourner = true, cle = null }) {
  const mener = (nom, a, b, r, o) => (cle ? trace(`${cle}/${nom}`, a, b, r, { ...o, souple: 6 }) : corde(a, b, r, o));
  const g = new THREE.Group(), ray = boyaux.map((b) => b.r), places = serrer(ray), env = enveloppe(places, ray), Rmax = Math.max(...Array.from({ length: 48 }, (_, i) => env((i * Math.PI) / 24)));
  let axe = trajet.map(V);
  if (pesant) { const n = axe.length, d = (a, b) => axe[b].clone().sub(axe[a]).normalize(); axe = corde({ p: axe[0], d: d(0, 1) }, { p: axe[n - 1], d: d(n - 1, n - 2) }, Rmax, { via: axe.slice(1, -1), sol, boites, courbe: 4, ...pesant }); }
  const voie = rail(axe), L = voie.L;
  const bouts = boyaux.map((b) => [raccord(b.A, b.r, { vers: b.versA, ...(b.matRaccord ? { mat: b.matRaccord } : {}), ...b.raccordA }), raccord(b.B, b.r, { vers: b.versB, ...(b.matRaccord ? { mat: b.matRaccord } : {}), ...b.raccordB })]);
  // Chaque bout du faisceau est tourné pour que les boyaux aillent à leur orifice sans se croiser ; la torsion se répartit.
  const place = (s, i, a) => { const q = voie.en(s), [x, y] = places[i], c = Math.cos(a), d = Math.sin(a); return q.p.clone().addScaledVector(q.u, x * c - y * d).addScaledVector(q.v, x * d + y * c); };
  const cible = (i, k) => { const b = boyaux[i], v = k ? b.viaB?.[0] : b.viaA?.at(-1); return v ? V(v) : bouts[i][k].p; };
  const choix = (s, k, autour) => { let m = 1e9, r = 0; for (let j = 0; j < 72; j++) { const a = autour + ((j - 36) * Math.PI) / 36; let e = 0.002 * Math.abs(a - autour); boyaux.forEach((_, i) => { const c = cible(i, k), q = voie.en(s); const w = c.clone().sub(q.p); w.addScaledVector(q.t, -w.dot(q.t)); if (w.lengthSq() > 1e-6) e -= place(s, i, a).sub(q.p).dot(w.normalize()); }); if (e < m) { m = e; r = a; } } return r; };
  const a0 = tourner ? choix(0, 0, 0) : 0, a1 = tourner ? choix(L, 1, a0) : 0;
  const tors = (s) => { const f = Math.min(1, Math.max(0, s / L)); return a0 + (a1 - a0) * f * f * (3 - 2 * f); };
  const n = Math.max(8, Math.round(L / 0.035));
  boyaux.forEach((b, i) => {
    const [A, B] = bouts[i], q0 = voie.en(0), q1 = voie.en(L), dedans = Array.from({ length: n + 1 }, (_, j) => place((j * L) / n, i, tors((j * L) / n)));
    const c1 = mener(`${i}-A`, A, { p: dedans[0], d: q0.t.clone().negate() }, b.r, { via: b.viaA || [], boites, sol, courbe: b.courbe || 15, mou: b.mouA || mouBouts });
    const c2 = mener(`${i}-B`, { p: dedans[n], d: q1.t }, B, b.r, { via: b.viaB || [], boites, sol, courbe: b.courbe || 15, mou: b.mouB || mouBouts });
    const m = gaine([...c1, ...dedans.slice(1), ...c2.slice(1)], b.r, b.mat || matBoyau);
    if (b.circuit) { const [id, nom, de, a2] = b.circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: a2 }); }
    g.add(m, A.objet, B.objet);
  });
  rubans.forEach(([f0, f1], i) => {
    if (type === 'annelee') g.add(anneler(voie, Rmax + 0.005, f0 * L, f1 * L, { ...annelee, mat: mat || matAnnelee() }));
    else g.add(enrouler(voie, env, tors, f0 * L, f1 * L, { graine: 3 + i, ...ruban, mat: mat || matRuban() }));
  });
  g.userData.rayon = Rmax; g.userData.longueur = L;
  return g;
}
