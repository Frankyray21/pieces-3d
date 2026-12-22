// Faisceaux de boyaux sous gaine des machines réelles (lot 6) : ruban spiralé noir enroulé à la main (STM-1500, unités 2873
// et 2884) ou gaine annelée grise (unité 2885). Les boyaux sont serrés l'un contre l'autre le long d'un trajet ; à chaque
// bout de la gaine ils se séparent et rejoignent leur orifice par une corde pesante, raccord compris.
//
//   const f = gaineFaisceau({
//     trajet: [[x, y, z], …],                    axe du faisceau, de A vers B (m)
//     boyaux: [{ A, B, r, versA, versB, viaA, viaB, mouA, mouB, courbe, matRaccord, circuit }, …],     A, B : prise(p, d)
//     rubans: [[0, 0.45], [0.6, 1]],             parts du trajet sous ruban (0 à 1) ; ailleurs les boyaux restent nus
//     boites, sol,                               obstacles et sol des bouts libres, comme corde() ; boites peut être une fonction (avec cle)
//     eviter: true,                              au sol, les bouts passent par-dessus ceux déjà posés du même faisceau
//   });
//   api.add(f);                                  f.userData.rayon : rayon de l'enveloppe ; lignes : tracé entier de chaque boyau
//
// serre : ruban bien tendu, tours égaux, bouts étranglés (manchon propre de l'unité 2885) ; axe : { … } options de couche() : l'axe du faisceau
// pèse et s'affaisse entre ses appuis (avec cle).
// type : 'ruban' (défaut) ou 'annelee' ; pesant : { mou, boites, courbe } pour laisser le faisceau pendre au lieu de suivre
// exactement le trajet ; ruban : { largeur, pas, ep, jeu, biais, mou, graine } ; annelee : { pas, creux } ; mat : matière de la gaine ;
// rubanAutour(ligne, R, options) : le même ruban autour d'un paquet de boyaux déjà posé.
// cle : nom des tracés calculés d'avance (../stm-1500/pose-boyau.js) ; sans elle, tout est calculé à la construction.
import * as THREE from 'three';
import { mat as matiere } from '../../viewer/materials.js';
import { raccord, corde, gaine } from '../_commun/raccords.js';
import { trace, boitesDe } from '../stm-1500/pose-boyau.js';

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

/** La même matière, teintée par sommet (crasse au pied des tours). */
const TEINTES = new WeakMap();
const parSommet = (m) => { if (!TEINTES.has(m)) TEINTES.set(m, Object.assign(m.clone(), { name: m.name, vertexColors: true })); return TEINTES.get(m); };

/**
 * Ruban plat enroulé à la main sur l'enveloppe, de s0 à s1 (m) : bande large et mince, posée en biais, chaque tour couché sur le bord du
 * précédent. Rien n'est régulier : recouvrement, biais, serrage, tours qui bâillent ; le dessous pend un peu sous le poids du paquet.
 * biais : avance (m) d'un côté à l'autre du paquet, en plus de l'hélice ; mou : pendant du dessous (m).
 */
function enrouler(voie, env, tors, s0, s1, { largeur = 0.048, pas = 0.046, ep = 0.003, jeu = 0.0008, graine = 3, biais = 0.011, mou = 0.004, serre = false, mat }) {
  const r = alea(graine), N = 22, P = [], F = [], C = [], bandes = [], tour = [];
  const ngl = Math.ceil((s1 - s0) / (pas * 0.55)) + 4;
  for (let i = 0; i < ngl; i++) {
    const q = r();     // un tour sur six bâille (boyau nu entre deux), un sur quatre se couche loin sur le précédent
    tour.push({ pas: pas * (q < 0.16 ? 1.12 + 0.14 * r() : q < 0.42 ? 0.62 + 0.12 * r() : 0.8 + 0.2 * r()), gon: (r() ** 2) * ep * 1.6, inc: biais * (0.6 + 0.8 * r()), cone: 0.9 + 0.9 * r(), ton: 0.84 + 0.22 * r(), ph: (r() - 0.5) * 0.7 });
  }
  if (serre) for (const t of tour) Object.assign(t, { pas: pas * (0.92 + 0.12 * r()), gon: 0, inc: biais * 0.5, cone: 0.9 + 0.25 * r(), ton: 0.94 + 0.1 * r() });
  let s = s0 + largeur * 0.5, j = 0, a = r() * 6;
  const pt = (sc, ang, h) => {
    const q = voie.en(Math.min(s1, Math.max(s0, sc))), d = q.u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(q.v, Math.sin(ang));
    const pend = mou * Math.max(0, -d.y) * Math.sqrt(Math.max(0, 1 - q.t.y * q.t.y));
    const bord = serre ? Math.max(0, 1 - Math.min(sc - s0, s1 - sc) / 0.03) : 0; // manchon serré : bouts étranglés sur les boyaux
    return q.p.clone().addScaledVector(d, env(ang - tors(sc)) * (1 - 0.12 * bord * bord) + h * (1 - 0.5 * bord) + pend).toArray();
  };
  // Travers de la bande, du bord couché sur le tour précédent au bord serré sur les boyaux : [place, hauteur, teinte].
  const TRAVERS = [[-1, 1.55, 0.92], [-0.93, 1.75, 1.04], [-0.3, 1.45, 1.02], [0.3, 1.0, 0.96], [0.72, 0.4, 0.78], [0.9, 0.12, 0.42], [1, 0, 0.2]];
  while (s < s1 - largeur * 0.42 && j < 8000) {
    const i = Math.floor(j / N), f = (j % N) / N, A = tour[Math.min(i, ngl - 1)], B = tour[Math.min(i + 1, ngl - 1)], m = (k) => A[k] * (1 - f) + B[k] * f;
    const h = jeu + m('gon'), w = largeur / 2, inc = m('inc') * Math.sin(a + m('ph')), co = m('cone'), t = m('ton');
    bandes.push(TRAVERS.map(([d, e, c]) => { const x = s + d * w + inc, y = h + e * ep * co; return { h: pt(x, a, y + ep * 0.55), b: pt(x, a, Math.max(0, y - ep * 0.35)), c: c * t }; }));
    a += (2 * Math.PI) / N; s += m('pas') / N; j++;
  }
  const n = bandes.length; if (n < 2) return new THREE.Group();
  const nappe = (f, inverse) => { const b = P.length, l = f(bandes[0]).length; bandes.forEach((q) => f(q).forEach(([x, c]) => { P.push(x); C.push(c, c * 0.985, c * 0.95); })); for (let i = 0; i < n - 1; i++) for (let k = 0; k < l - 1; k++) { const A = b + i * l + k, B = A + 1, D = A + l, E = D + 1; F.push(...(inverse ? [A, D, B, B, D, E] : [A, B, D, B, E, D])); } };
  const M = TRAVERS.length - 1;
  nappe((q) => q.map((x) => [x.h, x.c])); nappe((q) => q.map((x) => [x.b, 0.4]), true);
  nappe((q) => [[q[0].b, 0.3], [q[0].h, 0.6]]); nappe((q) => [[q[M].h, 0.42], [q[M].b, 0.3]]);
  for (const [q, inv] of [[bandes[0], false], [bandes[n - 1], true]]) { const b = P.length; for (const x of q) { P.push(x.h, x.b); C.push(...Array(6).fill(0.5)); } for (let l = 0; l < M; l++) { const A = b + 2 * l; F.push(...(inv ? [A, A + 1, A + 2, A + 1, A + 3, A + 2] : [A, A + 2, A + 1, A + 1, A + 2, A + 3])); } }
  for (let i = 0; i < F.length; i += 3) { const v = F[i + 1]; F[i + 1] = F[i + 2]; F[i + 2] = v; }   // faces tournées vers le dehors
  const o = maille(P, F, parSommet(mat));
  o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
  return o;
}

/**
 * Ruban enroulé autour d'une ligne centrale quelconque (points, m) : rayon constant R, ou enveloppe env(angle). Pour un paquet de boyaux que
 * la machine mène elle-même, sans gaineFaisceau. Mêmes options que ruban ci-dessus ; de, a : longueurs du départ (m) où il commence et finit.
 */
export function rubanAutour(ligne, R, { de = 0, a = Infinity, mat = null, ...o } = {}) {
  const voie = rail(ligne);
  return enrouler(voie, typeof R === 'function' ? R : () => R, () => 0, de, Math.min(a, voie.L), { ...o, mat: mat || matRuban() });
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
export function gaineFaisceau({ trajet, boyaux, rubans = [[0, 1]], type = 'ruban', ruban = {}, annelee = {}, mat = null, matBoyau = 'hose', boites = [], sol = 0, pesant = null, axe: pose = null, mouBouts = 1.03, tourner = true, eviter = false, cle = null }) {
  const poses = [], fixes = () => (typeof boites === 'function' ? boites() : boites), bo = () => (eviter ? [...fixes(), ...poses.flatMap(boitesDe).filter((q) => q[3] < 0.3)] : fixes());
  const mener = (nom, a, b, r, o) => {
    const p = cle ? trace(`${cle}/${nom}`, a, b, r, { ...o, boites: bo, souple: 6 }) : corde(a, b, r, { ...o, boites: bo() });
    if (eviter) poses.push({ userData: { points: p, rayon: r } });
    return p;
  };
  const g = new THREE.Group(), ray = boyaux.map((b) => b.r), places = serrer(ray), env = enveloppe(places, ray), Rmax = Math.max(...Array.from({ length: 48 }, (_, i) => env((i * Math.PI) / 24)));
  let axe = trajet.map(V);
  if (pesant) { const n = axe.length, d = (a, b) => axe[b].clone().sub(axe[a]).normalize(); axe = corde({ p: axe[0], d: d(0, 1) }, { p: axe[n - 1], d: d(n - 1, n - 2) }, Rmax, { via: axe.slice(1, -1), sol, boites, courbe: 4, ...pesant }); }
  if (pose) { const n = axe.length, d = (a, b) => axe[b].clone().sub(axe[a]).normalize(); axe = trace(`${cle}/AXE`, { p: axe[0], d: d(0, 1) }, { p: axe[n - 1], d: d(n - 1, n - 2) }, Rmax, { via: axe.slice(1, -1), sol, boites: fixes, mou: 1, courbe: 3.5, ...pose }); }
  const voie = rail(axe), L = voie.L;
  const bouts = boyaux.map((b) => [raccord(b.A, b.r, { vers: b.versA, ...(b.matRaccord ? { mat: b.matRaccord } : {}), ...b.raccordA }), raccord(b.B, b.r, { vers: b.versB, ...(b.matRaccord ? { mat: b.matRaccord } : {}), ...b.raccordB })]);
  // Chaque bout du faisceau est tourné pour que les boyaux aillent à leur orifice sans se croiser ; la torsion se répartit.
  const place = (s, i, a) => { const q = voie.en(s), [x, y] = places[i], c = Math.cos(a), d = Math.sin(a); return q.p.clone().addScaledVector(q.u, x * c - y * d).addScaledVector(q.v, x * d + y * c); };
  const cible = (i, k) => { const b = boyaux[i], v = k ? b.viaB?.[0] : b.viaA?.at(-1); return v ? V(v) : bouts[i][k].p; };
  const choix = (s, k, autour) => { let m = 1e9, r = 0; for (let j = 0; j < 72; j++) { const a = autour + ((j - 36) * Math.PI) / 36; let e = 0.002 * Math.abs(a - autour); boyaux.forEach((_, i) => { const c = cible(i, k), q = voie.en(s); const w = c.clone().sub(q.p); w.addScaledVector(q.t, -w.dot(q.t)); if (w.lengthSq() > 1e-6) e -= place(s, i, a).sub(q.p).dot(w.normalize()); }); if (e < m) { m = e; r = a; } } return r; };
  const a0 = tourner ? choix(0, 0, 0) : 0, a1 = tourner ? choix(L, 1, a0) : 0;
  const tors = (s) => { const f = Math.min(1, Math.max(0, s / L)); return a0 + (a1 - a0) * f * f * (3 - 2 * f); };
  const n = Math.max(8, Math.round(L / 0.035)), lignes = [];
  boyaux.forEach((b, i) => {
    const [A, B] = bouts[i], q0 = voie.en(0), q1 = voie.en(L), dedans = Array.from({ length: n + 1 }, (_, j) => place((j * L) / n, i, tors((j * L) / n)));
    const c1 = mener(`${i}-A`, A, { p: dedans[0], d: q0.t.clone().negate() }, b.r, { via: b.viaA || [], sol, courbe: b.courbe || 15, mou: b.mouA || mouBouts });
    const c2 = mener(`${i}-B`, { p: dedans[n], d: q1.t }, B, b.r, { via: b.viaB || [], sol, courbe: b.courbe || 15, mou: b.mouB || mouBouts });
    const l = [...c1, ...dedans.slice(1), ...c2.slice(1)], m = gaine(l, b.r, b.mat || matBoyau); lignes.push(l);
    if (b.circuit) { const [id, nom, de, a2] = b.circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: a2 }); }
    g.add(m, A.objet, B.objet);
  });
  rubans.forEach(([f0, f1], i) => {
    if (type === 'annelee') g.add(anneler(voie, Rmax + 0.005, f0 * L, f1 * L, { ...annelee, mat: mat || matAnnelee() }));
    else g.add(enrouler(voie, env, tors, f0 * L, f1 * L, { graine: 3 + i, ...ruban, mat: mat || matRuban() }));
  });
  g.userData.rayon = Rmax; g.userData.longueur = L; g.userData.lignes = lignes;
  return g;
}
