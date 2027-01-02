// Chaîne à rouleaux et ses deux roues : maillons intérieurs et extérieurs, axes rivés, rouleaux posés au fond des dents, brin tendu et brin mou.
// Proportions de la norme ASME B29.1, en parts du pas : rouleau 0,625 de diamètre, axe 0,312, plaques 0,95 et 0,82 de haut et 0,125 d'épais, rangs écartés de 1,153 (chaîne n° 80 : pas de 25,4 mm).
import * as THREE from 'three';
import { M, TAU, bague, cercle, exemplaires, groupe, maille, plaque, polaire, revol } from './outils.js';
import { souder } from './quincaillerie.js';

/** Boucle fermée sur deux roues de rayons r1 (au centre 0) et r2 (en c = [y, z]) : point et angle à la distance s. */
export function boucle(r1, r2, c) {
  const C = Math.hypot(...c), b = Math.atan2(c[1], c[0]), g = Math.acos((r1 - r2) / C);
  const a1 = r1 * (TAU - 2 * g), st = C * Math.sin(g), a2 = r2 * 2 * g, L = a1 + a2 + 2 * st;
  const point = (s0) => {
    let s = ((s0 % L) + L) % L;
    if (s < a1) return polaire(r1, b + g + s / r1);
    s -= a1;
    if (s < st) { const p = polaire(r1, b - g), q = polaire(r2, b - g), k = s / st; return [p[0] + (c[0] + q[0] - p[0]) * k, p[1] + (c[1] + q[1] - p[1]) * k]; }
    s -= st;
    if (s < a2) { const q = polaire(r2, b - g + s / r2); return [c[0] + q[0], c[1] + q[1]]; }
    s -= a2;
    const p = polaire(r1, b + g), q = polaire(r2, b + g), k = s / st;
    return [c[0] + q[0] + (p[0] - c[0] - q[0]) * k, c[1] + q[1] + (p[1] - c[1] - q[1]) * k];
  };
  return { L, point, A1: b + g, A2: b - g, S2: a1 + st };
}

/** Rayon primitif d'une roue de z dents : les axes de la chaîne y passent. */
export const primitif = (z, pas) => pas / (2 * Math.sin(Math.PI / z));
/** Contour d'une roue de chaîne : un creux rond par rouleau, des dents amincies vers la pointe. Un creux est centré sur l'angle 0. leger : moins de points, pour une tête posée sur sa foreuse. */
export function dentsChaine(z, pas, leger = false) {
  const nj = leger ? 2 : 4;
  const rp = primitif(z, pas), rt = (pas * (0.6 + 1 / Math.tan(Math.PI / z))) / 2, rc = 0.3155 * pas, h = rt - rp, out = [];
  for (let i = 0; i < z; i++) {
    const a = (i * TAU) / z, c = Math.cos(a), s = Math.sin(a), mettre = (r, l) => out.push([r * c - l * s, r * s + l * c]); // r : vers le dehors, l : en travers du creux
    const flanc = [[rp + h * 0.02, 0.326], ...(leger ? [] : [[rp + h * 0.55, 0.372]]), [rt - (0.47 * pas) ** 2 / (2 * rt), 0.47]];
    for (const [r, l] of [...flanc].reverse()) mettre(r, -l * pas);
    for (let j = 0; j <= nj; j++) { const f = ((-64 + (128 * j) / nj) * Math.PI) / 180; mettre(rp - rc * Math.cos(f), rc * Math.sin(f)); }
    for (const [r, l] of flanc) mettre(r, l * pas);
  }
  return out;
}
/** Roue de chaîne de z dents, rangs rangées de dents écartées de large, centrée en x, alésage ra ; moyeu : [[x0, x1, r], ...] en plus du corps entre les rangs. */
export function pignonChaine({ z, pas, rangs = 1, large = pas * 1.153, x = 0, ra = 0, m = M.acier, moyeu = [], corps = null, leger = false }) {
  const t = Math.min(0.56 * pas, large * 0.5), rp = primitif(z, pas), rb = corps ?? Math.max(ra * 1.15, rp - 0.6 * pas), C = dentsChaine(z, pas, leger), l0 = -((rangs - 1) * large) / 2, pieces = [];
  for (let j = 0; j < rangs; j++) {
    const xc = x + l0 + j * large, q = plaque(C, xc - t / 2, xc + t / 2, m, ra > 0 ? [cercle(ra, leger ? 22 : 36)] : []), P = q.geometry.attributes.position; // pointes amincies de chaque côté, pour que la chaîne se pose sans accrocher
    for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getY(i), P.getZ(i)), k = (r - rp - 0.02 * pas) / (0.25 * pas); if (k > 0) P.setX(i, xc + (P.getX(i) - xc) * (1 - 0.42 * Math.min(1, k))); }
    const g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry; g.computeVertexNormals(); pieces.push(maille(g, m));
    if (j) pieces.push(bague(xc - large + t / 2 - 1e-4, xc - t / 2 + 1e-4, ra, rb, m, { n: leger ? 24 : 40 }));
  }
  for (const [a, b, r] of moyeu) pieces.push(bague(a, b, ra, r, m, { n: leger ? 28 : 44 }));
  return souder(...pieces);
}

/** Plaque en huit, du premier axe (0) au second (pas), vers +Y : h, demi-hauteur ; k, pincement de la taille ; n, côtés de chaque bout rond. */
function huit(pas, h, k, n = 6) {
  const c = [], a = 0.42;
  for (let i = 0; i <= n; i++) { const f = -a + ((Math.PI + 2 * a) * i) / n; c.push([pas + h * Math.sin(f), h * Math.cos(f)]); }
  c.push([pas / 2, -h * k]);
  for (let i = 0; i <= n; i++) { const f = -a + ((Math.PI + 2 * a) * i) / n; c.push([-h * Math.sin(f), -h * Math.cos(f)]); }
  c.push([pas / 2, h * k]); return c;
}
/**
 * Chaîne à rouleaux entre une roue de z1 dents (au centre 0) et une de z2 dents vers l'angle b ; l'entraxe est ajusté au nombre pair de maillons (ou à maillons, s'il est donné).
 * large : écart de deux rangs, c'est aussi la largeur hors tout d'un rang. mou : brin qui pend, 'A' (celui qui quitte la roue 1 quand l'angle grandit), 'B' (celui qui y revient), null (celui du haut) ; fleche : en part de sa longueur.
 * attache : le maillon qui ferme la chaîne, riveté ou soudé, est peint en jaune (groupe.attache) ; on le suit des yeux.
 * leger : moins de côtés aux bouts ronds, pour une tête posée sur sa foreuse.
 * tourner(distance) pose les maillons et rend les angles des deux roues faites par roue1 et roue2 (ou par pignonChaine).
 */
export function chaine({ z1, z2, pas, entraxe, b = 0, rangs = 1, large = 0.018, x = 0, maillons = null, mou = null, fleche = 0.02, attache = false, leger = false }) {
  const r1 = primitif(z1, pas), r2 = primitif(z2, pas), p1 = TAU / z1, p2 = TAU / z2;
  // Le long de la chaîne, on compte en maillons : un par dent sur une roue, un par pas sur un brin
  const etat = (C) => { const g = Math.acos((r1 - r2) / C), S = C * Math.sin(g), f = fleche * S, n1 = (TAU - 2 * g) / p1, n2 = (2 * g) / p2, s = S / pas, d = s + (8 * f * f) / (3 * S * pas); return { g, S, f, n1, n2, s, d, N: n1 + n2 + s + d }; };
  let C = entraxe; const N = maillons || 2 * Math.round(etat(C).N / 2);
  for (let i = 0; i < 30; i++) C += ((N - etat(C).N) * pas) / 2;
  const E = etat(C), c = polaire(C, b), A1 = b + E.g, A2 = b - E.g, q1 = [polaire(r1, A2), polaire(r1, A1)], q2 = [polaire(r2, A2), polaire(r2, A1)].map(([y, z]) => [c[0] + y, c[1] + z]);
  const haut = q1[0][0] + q2[0][0] > q1[1][0] + q2[1][0] ? 'A' : 'B', lache = mou || haut, nA = lache === 'A' ? E.d : E.s, nB = lache === 'B' ? E.d : E.s, u2 = E.n1 + nA;
  const brin = (p, q, w, pend, out) => { out[0] = p[0] + (q[0] - p[0]) * w - (pend ? 4 * E.f * w * (1 - w) * Math.abs((q[1] - p[1]) / E.S) : 0); out[1] = p[1] + (q[1] - p[1]) * w; return out; };
  const axe = (u0, out) => { // axe de maillon à u maillons du début de l'arc de la roue 1
    let u = ((u0 % N) + N) % N;
    if (u < E.n1) { const a = A1 + u * p1; out[0] = r1 * Math.cos(a); out[1] = r1 * Math.sin(a); return out; } u -= E.n1;
    if (u < nA) return brin(q1[0], q2[0], u / nA, lache === 'A', out); u -= nA;
    if (u < E.n2) { const a = A2 + u * p2; out[0] = c[0] + r2 * Math.cos(a); out[1] = c[1] + r2 * Math.sin(a); return out; } u -= E.n2;
    return brin(q2[1], q1[1], u / nB, lache === 'B', out);
  };
  // Une plaque épaisse vaut deux plaques voisines entre deux rangs ; jeu entre les plaques : un vingtième de leur épaisseur
  const ep = Math.min(0.125 * pas, large * 0.108), l0 = -((rangs - 1) * large) / 2, xr = Array.from({ length: rangs }, (_, j) => x + l0 + j * large), xo = large / 2 - ep * 1.1, xi = large / 2 - ep * 2.2;
  const bouts = leger ? 4 : 6, dehors = huit(pas, 0.41 * pas, 0.8, bouts), dedans = huit(pas, 0.475 * pas, 0.9, bouts), geo = (...l) => souder(...l).children[0].geometry, fin = rangs * large * 0.5 + 0.06 * pas;
  const plaquesDehors = (m) => [plaque(dehors, xr[0] - large / 2 + ep * 0.1, xr[0] - xo, m), plaque(dehors, xr[rangs - 1] + xo, xr[rangs - 1] + large / 2 - ep * 0.1, m), ...xr.slice(1).map((v) => plaque(dehors, v - large + xo, v - xo, m))];
  const exterieurs = exemplaires(geo(...plaquesDehors(M.sombre)), M.sombre, N / 2), interieurs = exemplaires(geo(...xr.flatMap((v) => [plaque(dedans, v - xi - ep, v - xi, M.acier), plaque(dedans, v + xi, v + xi + ep, M.acier)])), M.acier, N / 2);
  const rivet = (s) => (leger ? maille(new THREE.CircleGeometry(0.17 * pas, 7).rotateY((s * Math.PI) / 2).translate(x + s * fin, 0, 0), M.rectifie) : maille(souder(maille(new THREE.CylinderGeometry(s > 0 ? 0.15 * pas : 0.185 * pas, s > 0 ? 0.185 * pas : 0.15 * pas, 0.03 * pas, 8, 1, true).rotateZ(-Math.PI / 2).translate(x + s * (fin - 0.015 * pas), 0, 0), M.rectifie), maille(new THREE.CircleGeometry(0.15 * pas, 8).rotateY((s * Math.PI) / 2).translate(x + s * fin, 0, 0), M.rectifie)).children[0].geometry, M.rectifie));
  const rouleau = (a, b, r, n) => maille(new THREE.CylinderGeometry(r, r, b - a, n, 1, true).rotateZ(Math.PI / 2).translate((a + b) / 2, 0, 0), M.rectifie); // sans bouts : les plaques les cachent
  const axes = exemplaires(geo(rouleau(x - fin + (leger ? 0 : 0.03 * pas), x + fin - (leger ? 0 : 0.03 * pas), 0.156 * pas, 7), rivet(1), rivet(-1), ...xr.map((v) => rouleau(v - xi + ep * 0.05, v + xi - ep * 0.05, 0.3125 * pas, leger ? 9 : 12))), M.rectifie, N);
  const g = groupe(exterieurs, interieurs, axes); let jaune = null;
  if (attache) { // cordon de soudure autour de chaque bout d'axe du maillon qui ferme la chaîne
    const bout = (s, y) => { const q = revol([[x + s * (rangs * large * 0.5 - ep * 0.12), 0.15 * pas], [x + s * (rangs * large * 0.5 - ep * 0.12), 0.27 * pas], [x + s * (rangs * large * 0.5 + ep * 0.3), 0.2 * pas], [x + s * (rangs * large * 0.5 + ep * 0.3), 0.15 * pas]], M.jaune, { n: 14 }); q.position.y = y; return q; };
    jaune = souder(...plaquesDehors(M.jaune), ...[-1, 1].flatMap((s) => [bout(s, 0), bout(s, pas)])); jaune.traverse((q) => { q.userData.net = true; }); g.attache = groupe(jaune); // repère : il reste plein en vue translucide
  }
  const P = [0, 0], Q = [0, 0];
  const tourner = (s0, zmax = Infinity) => { // zmax : les maillons qui passent devant ce plan ne se dessinent pas (chaîne coupée)
    const s = s0 / (r1 * p1);
    for (let i = 0; i < N; i++) {
      axe(i + s, P); axe(i + s + 1, Q); const a = Math.atan2(Q[1] - P[1], Q[0] - P[0]), e = P[1] > zmax || Q[1] > zmax ? RIEN : undefined; axes.placer(i, 0, P[0], P[1], a, P[1] > zmax ? RIEN : undefined);
      if (i % 2) interieurs.placer(i >> 1, 0, P[0], P[1], a, e); else if (jaune && i === 0) { jaune.position.set(0, P[0], P[1]); jaune.rotation.x = a; jaune.scale.setScalar(e ? 1e-6 : 1); exterieurs.placer(0, 0, P[0], P[1], a, RIEN); } else exterieurs.placer(i >> 1, 0, P[0], P[1], a, e);
    }
    for (const o of [exterieurs, interieurs, axes]) o.fini();
    return [A1 + s * p1, A2 + (s - u2) * p2];
  };
  const roue = (z, ra, m) => pignonChaine({ z, pas, rangs, large, x, ra, m });
  return { groupe: g, r1, r2, c, C, N, tourner, tendu: lache === 'A' ? 'B' : 'A', roue1: (ra, m = M.acier) => roue(z1, ra, m), roue2: (ra, m = M.acier) => roue(z2, ra, m) };
}
const RIEN = new THREE.Vector3(1e-6, 1e-6, 1e-6);
