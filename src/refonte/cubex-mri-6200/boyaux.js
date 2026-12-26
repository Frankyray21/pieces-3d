// Boyaux de la 6200 (rep. 12 : mât ; rep. 16 : raccordement et câble de console). Chaque boyau va d'une prise réelle à une
// autre (../_commun/raccords.js). Le banc de forage (droite) sert la tête, l'avance et les tables ; le banc de mise en
// place (gauche) sert les stabilisateurs, la glissière, l'appui et l'extension du mât. Les orifices sont au dos des bancs, face à
// face au milieu du plateau : de là, les boyaux du mât passent en nappe sur le peigne du cadre avant, les autres se couchent
// sur la plaque, bridés.
import { S, THREE, G, T, ty, soud, vis, bloc, tourne, versAxe, V, PI, rad, C, MAT, mm, CONSOLE, consoleBas, consoleHaut, priseBanc, dirBanc, prisePompe, priseTete, priseAir, priseAvance, priseAppui, priseExtension, priseRetenue, priseCentreur, priseCollecteur, priseEau, priseTrans, priseTransP, priseTransT, PRISE_COFFRET, priseSortieAir, PLAQUE, POSE, COLLECTEUR } from './organes.js';
import { prise, raccord, corde, gaine } from '../_commun/raccords.js';
import { surLigne, sangle } from './sangle.js';
import TRACES from './traces.js';

const R4 = 0.0083, R5 = 0.009, R6 = 0.01;          // rayons extérieurs : 1/4 à 5/16, 3/8, 3/8 à 1/2 po
const HP = PLAQUE.y;
/**
 * Ligne moyenne d'un boyau : corde pesante calculée d'avance (traces.js, dixièmes de millimètre), refaite sur place si un
 * de ses bouts a bougé de plus de 2 mm. globalThis.TRACEUR = {} (hors du site) : tout recalculer et y noter les lignes.
 */
function ligne(id, a, b, r, o) {
  const noter = globalThis.TRACEUR, t = !noter && TRACES[id];
  if (t) {
    const p = []; for (let i = 0; i < t.length; i += 3) p.push(new THREE.Vector3(t[i], t[i + 1], t[i + 2]).multiplyScalar(1e-4));
    if (p[0].distanceTo(a.p) < 0.002 && p[p.length - 1].distanceTo(b.p) < 0.002) return p;
  }
  if (o.fixe) {   // gros boyau raide et court : courbe adoucie, sans pesanteur
    const l = (q) => [2, 4].map((k) => q.p.clone().addScaledVector(q.d, k * r)), k = new THREE.CatmullRomCurve3([a.p, ...l(a), ...(o.via || []).map(V), ...l(b).reverse(), b.p], false, 'centripetal'), p = k.getSpacedPoints(Math.max(20, Math.round(k.getLength() / (0.9 * r)))), w = new THREE.Vector3();
    for (let t = 0; t < 14; t++) for (let i = 3; i < p.length - 3; i++) p[i].lerp(w.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5), 0.5);
    if (noter) noter[id] = p.flatMap((v) => v.toArray().map((x) => Math.round(x * 1e4)));
    return p;
  }
  // seuls comptent les volumes à moins de 20 cm du tracé de départ
  const c = new THREE.CatmullRomCurve3([a.p, ...(o.via || []).map(V), b.p], false, 'centripetal').getSpacedPoints(60), q = new THREE.Vector3(), m = 0.2;
  const boites = (o.boites || []).filter((k) => { const [x0, x1, y0, y1, z0, z1] = k.b || k; return c.some((v) => { q.copy(v); if (k.b) q.set(k.c[0] + (v.x - k.c[0]) * Math.cos(k.a) + (v.y - k.c[1]) * Math.sin(k.a), k.c[1] - (v.x - k.c[0]) * Math.sin(k.a) + (v.y - k.c[1]) * Math.cos(k.a), v.z); return q.x > x0 - m && q.x < x1 + m && q.y > y0 - m && q.y < y1 + m && q.z > z0 - m && q.z < z1 + m; }); });
  const p = corde(a, b, r, { ...o, boites, tours: noter ? 450 : 120 });
  if (noter) noter[id] = p.flatMap((v) => v.toArray().map((x) => Math.round(x * 1e4)));
  return p;
}
// ------------------------------------------------------------------ petites pièces des boyaux
/** Raccord traversant une platine : corps fileté et contre-écrou, le long de d. */
const traversee = (p, d, r) => { const g = G(T(S.cyl(r * 0.95, r * 2.6, 'zinc', { seg: 16 }), [0, 0, 0]), T(S.nut(r * 2.9, r * 0.9, 'zinc'), [0, r * 0.95, 0])); versAxe(p, d).decompose(g.position, g.quaternion, g.scale); return G(g); };
/** Té sur un orifice : cube forgé vissé sur l'adaptateur. Rend l'objet et ses deux sorties (dans l'axe, de côté). */
function te(q, cote, r) {
  const D = q.d.clone(), W = V(cote).normalize(), c = q.p.clone().addScaledVector(D, 2.4 * r), g = G();
  const m = T(G(S.box(2.5 * r, 2.5 * r, 2.5 * r, 'zinc', { r: 0.25 * r })), c.toArray()); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(W, D, W.clone().cross(D))); g.add(m);
  const n = G(T(S.nut(2.35 * r, 1.2 * r, 'zinc'), [0, 0.6 * r, 0])); versAxe(q.p, D).decompose(n.position, n.quaternion, n.scale); g.add(n);
  const bout = (d) => ({ p: c.clone().addScaledVector(d, 1.24 * r), d: d.clone() });
  return { o: g, axe: bout(D), cote: bout(W) };
}
/** Peigne : semelle, étriers et vis serrant des boyaux côte à côte. l : [z, y, r] ; axe des boyaux selon X, semelle à y0. */
function peigne(x, l, y0, { ep = 0.02, m = 'zinc' } = {}) {
  const zs = l.map((b) => b[0]), z0 = Math.min(...zs) - 0.024, z1 = Math.max(...zs) + 0.024, g = G(T(S.box(ep + 0.006, 0.005, z1 - z0, m, { r: 0.0008 }), [x, y0 - 0.0025, (z0 + z1) / 2]));
  for (const [z, y, r] of l) g.add(T(S.shell(r + 0.0028, r, ep, m, { axis: 'x', seg: 18 }), [x, y, z]), T(S.box(ep * 0.7, Math.max(0.002, y - r - y0), r * 0.9, m), [x, (y0 + y - r) / 2, z]));
  return g.add(vis([[x, y0, z0 + 0.009], [x, y0, z1 - 0.009]], 0.0079));
}
/** Bouchon mâle à six pans sur un orifice libre. */
const bouchon = (q, r) => { const g = G(T(S.nut(2.5 * r, 0.9 * r, 'zinc'), [0, 0.45 * r, 0]), T(S.cyl(0.8 * r, 0.7 * r, 'zinc', { seg: 14 }), [0, 1.2 * r, 0])); versAxe(q.p, q.d).decompose(g.position, g.quaternion, g.scale); return G(g); };
/** Bride double vissée à la plaque : deux colliers côte à côte sur une patte. */
const bride = (x, z) => G(T(S.box(0.016, 0.0022, 0.07, 'zinc', { r: 0.0008 }), [x, HP + 0.0011, z]), ...[1, -1].flatMap((s) => [T(S.shell(R4 + 0.0024, R4 + 0.0002, 0.014, 'zinc', { axis: 'x', seg: 18 }), [x, HP + R4, z + s * 0.009]), T(S.nut(0.0095, 0.005, 'zinc'), [x, HP + 0.0045, z + s * 0.027])]));
/** Collier à deux demi-coquilles sur garniture de caoutchouc, oreilles boulonnées, patin ; pied : du boyau vers la tôle. */
function collierLarge({ p, d }, r, pied, { h = 0.004, m = 'zinc', sous = [] } = {}) {
  const Yv = V(pied).normalize().negate(), X = d.clone(); Yv.addScaledVector(X, -Yv.dot(X)).normalize(); const L = 0.036;
  const g = G(T(S.shell(r + 0.004, r - 0.0004, L + 0.008, 'rubber', { axis: 'x', seg: 30 }), [0, 0, 0]), T(S.shell(r + 0.0085, r + 0.0036, L, m, { axis: 'x', seg: 30 }), [0, 0, 0]), T(S.box(L + 0.012, h, 2 * r + 0.075, m, { r: 0.001 }), [0, -r - 0.004 - h / 2, 0]));
  for (const z of [-1, 1]) g.add(T(S.box(L, 0.005, 0.03, m, { r: 0.001 }), [0, 0.0035, z * (r + 0.019)]), T(S.box(L, r + 0.004, 0.012, m, { r: 0.001 }), [0, -r / 2 - 0.001, z * (r + 0.014)]), vis([[0, 0.006, z * (r + 0.022)]], 0.0095));
  if (sous.length) g.add(...sous);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(X, Yv, new THREE.Vector3().crossVectors(X, Yv)).setPosition(p));
  return G(g);
}
const etiqueter = (m, [id, nom, de, a]) => { Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: a }); return m; };

/**
 * Faisceau : n boyaux entre deux jeux de prises, réunis autour d'une même corde pesante (âme) entre A et B, serrés dans
 * une gaine spirale. lignes : [{ de, a, circuit, versA, versB }] ; r : rayon des boyaux.
 */
function faisceau(lignes, r, A, B, { gaineDe = 0.06, gaineA = 0.94, ...o } = {}) {
  const n = lignes.length, Rf = n < 3 ? r * 1.06 : (r * 1.05) / Math.sin(PI / n), Rg = Rf + r;
  const c = new THREE.CatmullRomCurve3(ligne('faisceau-mat', { p: V(A.p), d: V(A.d) }, { p: V(B.p), d: V(B.d) }, Rg, o), false, 'centripetal'), L = c.getLength(), K = Math.max(8, Math.round(L / 0.09)), g = G(), rep = [];
  let u = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k <= K; k++) { const t = c.getTangentAt(k / K); u = u.clone().addScaledVector(t, -u.dot(t)); if (u.length() < 0.05) u.set(1, 0, 0).addScaledVector(t, -t.x); u.normalize(); rep.push([c.getPointAt(k / K), u.clone(), new THREE.Vector3().crossVectors(t, u)]); }
  const place = (k, a) => rep[k][0].clone().addScaledVector(rep[k][1], Math.cos(a) * Rf).addScaledVector(rep[k][2], Math.sin(a) * Rf);
  // chaque boyau prend la place du faisceau la plus proche de son orifice de départ, puis d'arrivée
  const rac = lignes.map((l) => [raccord(l.de, r, { vers: l.versA }), raccord(l.a, r, { vers: l.versB })]);
  const perm = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perm([...l.slice(0, i), ...l.slice(i + 1)]).map((p) => [x, ...p])));
  let best = null;
  for (const p of perm(lignes.map((_, i) => i))) for (const ph of [0, 0.5]) for (const tr of [-0.5, -0.25, 0, 0.25, 0.5]) {
    let s = 0; p.forEach((j, i) => { const a = ((j + ph) / n) * 2 * PI; s += place(0, a).distanceTo(rac[i][0].p) + place(K, a + tr * 2 * PI).distanceTo(rac[i][1].p) + Math.abs(tr) * 0.01; });
    if (!best || s < best.s) best = { s, p, ph, tr };
  }
  lignes.forEach((l, i) => {
    const a0 = ((best.p[i] + best.ph) / n) * 2 * PI, [a, b] = rac[i], pts = [];
    for (let k = 0; k <= K; k++) pts.push(place(k, a0 + best.tr * 2 * PI * (k / K)));
    const bout = (q, d, P0) => { const e = Math.min(9 * r, q.distanceTo(P0) * 0.35); return [q, q.clone().addScaledVector(d, 2.5 * r), q.clone().addScaledVector(d, 2.5 * r + e)]; };
    g.add(etiqueter(gaine([...bout(a.p, a.d, pts[0]), ...pts, ...bout(b.p, b.d, pts[K]).reverse()], r, 'hose', { radial: 9, pas: 3 }), l.circuit), a.objet, b.objet);
  });
  // gaine spirale : ruban plat enroulé
  const pas = 0.03, Q = 28, N = Math.round(((gaineA - gaineDe) * L) / pas), M = N * Q, P0 = [], I = [];
  for (let i = 0; i <= M; i++) {
    const s = gaineDe + ((gaineA - gaineDe) * i) / M, q = c.getPointAt(s), t = c.getTangentAt(s), f = Math.min(K - 1e-6, s * K), k = Math.floor(f), U = rep[k][1].clone().lerp(rep[k + 1][1], f - k); U.addScaledVector(t, -U.dot(t)).normalize();
    const W = new THREE.Vector3().crossVectors(t, U), an = (i / Q) * 2 * PI, d = U.multiplyScalar(Math.cos(an)).addScaledVector(W, Math.sin(an));
    for (const [e, h] of [[-0.0132, 0.0008], [-0.012, 0.0024], [0, 0.0028], [0.012, 0.0024], [0.0132, 0.0008]]) { const v = q.clone().addScaledVector(d, Rg + h).addScaledVector(t, e); P0.push(v.x, v.y, v.z); }
    if (i) for (let j = 0; j < 4; j++) { const a = (i - 1) * 5 + j, b = a + 5; I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); geo.setIndex(I); geo.computeVertexNormals();
  const ruban = new THREE.Mesh(geo, C.spirale); ruban.userData.noEdges = true; g.add(ruban);
  return g;
}
/** Boyau entre deux prises : raccords aux deux bouts, corde pesante entre les deux, circuit étiqueté. */
function simple(A, B, r, circuit, { versA = null, versB = null, raccordA = {}, raccordB = {}, mat = 'hose', matRaccord = 'zinc', radial = r > 0.0125 ? 12 : 8, pas = r > 0.0125 ? 2.1 : 3, ...o } = {}) {
  const a = raccord(A, r, { vers: versA, mat: matRaccord, ...raccordA }), b = raccord(B, r, { vers: versB, mat: matRaccord, ...raccordB }), l = ligne(circuit[0] + (circuit[4] || ''), a, b, r, o);
  const g = G(etiqueter(gaine(l, r, mat, { radial, pas }), circuit), a.objet, b.objet); g.userData.ligne = l; return g;
}

// ------------------------------------------------------------------ volumes que les boyaux contournent
const X0 = MAT.x, Y0 = MAT.y, md = (x0, x1, y0, y1, z0, z1) => [X0 + x0, X0 + x1, Y0 + y0, Y0 + y1, z0, z1];
/** Plaque principale, ouverte au passe-câble carré de 3 1/16 po (page F07). */
const PASSE = [1.568, 1.646, -0.472, -0.394];
const PLT = [[0.676, PASSE[0], 0.752, HP, -0.838, 0.838], [PASSE[1], 2.514, 0.752, HP, -0.838, 0.838], [PASSE[0], PASSE[1], 0.752, HP, PASSE[3], 0.838], [PASSE[0], PASSE[1], 0.752, HP, -0.838, PASSE[2]]];
const PL = [0.676, 2.514, 0.752, HP, -0.838, 0.838];
const OC = [2.709, 1.042], pen = (u0, u1, n0, n1, z0, z1) => ({ b: [OC[0] + u0, OC[0] + u1, OC[1] + n0, OC[1] + n1, z0, z1], c: OC, a: rad(-28.36) });
const CADRE = [pen(-0.002, 0.1, -0.09, 0.07, -0.84, 0.84), pen(0.584, 0.686, -0.09, 0.07, -0.84, 0.84), pen(0.05, 0.634, -0.012, 0.046, -0.657, 0.657), pen(0, 0.684, -0.09, 0.004, -0.856, -0.73), pen(0, 0.684, -0.09, 0.004, 0.73, 0.856)];
const GLIS = [[3.03, 3.425, 0.62, 1.06, -0.668, 0.668], ...[1, -1].flatMap((s) => [[2.9, 2.97], [2.96, 3.04]].map(([a, b], i) => [a, b, 0.7, i ? 1.056 : 1.02, Math.min(s * 0.63, s * 0.66), Math.max(s * 0.63, s * 0.66)]))];
const DOS = [[3.32, 3.452, 0.65, 1.43, -0.4, 0.4], md(-0.27, -0.155, 0.65, 1.61, -0.39, 0.385), md(-0.28, -0.19, 0.1, 1.98, 0.415, 0.505)];
const POUTRES = [md(-0.213, 0.113, 0, 3.2, -0.326, -0.22), md(-0.213, 0.113, 0, 3.2, 0.22, 0.326), md(-0.325, -0.2, 0.23, 0.67, -0.31, -0.22), md(-0.325, -0.2, 0.23, 0.67, 0.22, 0.31)];
const CHARIOT = [md(0.016, 0.172, 1.43, 1.955, -0.437, 0.437), md(0.016, 0.172, 1.9, 2.115, 0.17, 0.437), md(0.016, 0.172, 1.9, 2.115, -0.437, -0.17), md(0.14, 0.275, 1.72, 1.835, -0.535, -0.3)];
const TETE = [md(0.14, 0.75, 1.45, 1.78, -0.285, 0.285), md(0.43, 0.61, 1.74, 1.95, 0.125, 0.285), md(0.43, 0.61, 1.74, 1.95, -0.285, -0.125), md(0.435, 0.608, 1.74, 2.09, -0.088, 0.088), md(0.335, 0.605, 1.75, 2.095, -0.08, 0.08)];
const APPUI = [md(-0.127, -0.013, 0.12, 3.2, 0.452, 0.567), md(-0.18, 0.04, 0.44, 0.5, 0.3, 0.612), md(-0.18, 0.04, 2.73, 2.78, 0.3, 0.612), md(-0.03, 0.2, 0.6, 0.98, 0.43, 0.585)];
const TABLES = [md(-0.03, 0.4, 0, 0.27, 0.36, 0.49), md(-0.03, 0.8, 0, 0.3, -0.37, 0.37), md(-0.16, -0.04, 0.54, 0.78, -0.61, -0.3)];
const MOTEUR = [[0.9, 1.44, 0.9, 1.28, -0.65, 0.1]];
/** Volumes tournés (supports, bancs, coffrets) découpés en petites boîtes droites. */
const obliques = (k) => { const l = [], q = new THREE.Vector3(); for (const [x0, x1, y0, y1, z0, z1, nx, nz] of [[-0.15, 0.21, 0.926, 0.938, -0.2, 0.006, 9, 5], [-0.15, 0.21, 0.926, 1.454, -0.006, 0.006, 9, 1], [-0.06, 0.2, 0.936, 1.42, -0.166, -0.02, 5, 3], [-0.15, 0.21, 1.442, 1.6, -0.2, 0.006, 9, 5], [-0.075, 0.23, 1.02, 1.39, 0.03, 0.165, 7, 3]]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const b = [9, -9, 9, -9, 9, -9]; for (const u of [i, i + 1]) for (const w of [j, j + 1]) for (const y of [y0, y1]) { q.set(x0 + ((x1 - x0) * u) / nx, y, z0 + ((z1 - z0) * w) / nz).applyMatrix4(POSE[k]); [q.x, q.y, q.z].forEach((v, m) => { b[2 * m] = Math.min(b[2 * m], v); b[2 * m + 1] = Math.max(b[2 * m + 1], v); }); } l.push(b); } return l; };
const BOSS = [[0.264, -0.558], [0.219, -0.467], [0.503, -0.441], [0.459, -0.35], [0.411, 0.416], [0.448, 0.511], [0.162, 0.512], [0.199, 0.606]].map(([x, z]) => [PLAQUE.x + x - 0.026, PLAQUE.x + x + 0.026, HP - 0.01, HP + 0.083, z - 0.026, z + 0.026]).concat([[0.058, 0.559], [0.017, 0.62], [0.088, 0.639], [-0.162, -0.245], [-0.061, -0.271], [-0.162, -0.169], [-0.061, -0.144], [0.334, 0.644], [0.395, 0.716], ...[-0.74, -0.093, 0.589].flatMap((x) => [[x, -0.794], [x, -0.706]])].map(([x, z]) => [PLAQUE.x + x - 0.02, PLAQUE.x + x + 0.02, HP - 0.01, HP + 0.033, z - 0.02, z + 0.02]));
/** Poteau central du toit. */
const POTEAU = [[1.574, 1.63, HP, 1.55, -0.027, 0.027], [1.57, 1.635, HP, 0.815, -0.08, 0.08]];
/** Réservoir en tranches (face avant inclinée), ses bouts de toit, le capot du moteur de la pompe à eau. */
const CUVE = [...Array.from({ length: 24 }, (_, i) => { const y0 = 0.755 + i * 0.03177; return [0.008, 0.538 - 0.01177 * i, y0, y0 + 0.03177, -0.5, 0.5]; }), [-0.29, 0.268, 1.51, 1.5375, -0.49, 0.49], [0.31, 0.606, 1.332, 1.342, 0.019, 0.419], [0.37, 0.43, 1.54, 1.6, -0.5, 0.5]];
/** Dessus des chenilles, flancs du châssis, stabilisateurs, pattes du toit. */
const ENTOUR = [1, -1].flatMap((s) => { const e = (x0, x1, y0, y1, z0, z1) => [x0, x1, y0, y1, Math.min(s * z0, s * z1), Math.max(s * z0, s * z1)]; return [e(0.6, 2.93, 0, 0.718, 0.545, 0.854), e(0.535, 3.005, 0.15, 0.62, 0.545, 0.854), e(-0.226, 2.55, 0.32, 0.76, 0.474, 0.497), e(2.55, 2.67, 0.32, 0.86, 0.474, 0.497), e(0.33, 0.45, 0.25, 0.835, 0.585, 0.705), e(0.325, 0.455, 0.33, 0.6, 0.49, 0.6), e(2.9, 3.02, 0.25, 0.945, 0.975, 1.095), e(2.44, 2.53, 0.85, 1.55, 0.43, 0.53), e(2.55, 2.70, 0.9, 1.5, 0.43, 0.53)]; });
const POMPES = [[0.98, 1.24, 0.89, 1.12, 0.08, 0.66]];
const PLATEAU = [PL, ...POTEAU, [0.65, 0.69, 0.752, HP + 0.006, -0.838, -0.7], [0.65, 0.69, 0.752, HP + 0.006, 0.7, 0.838], ...BOSS, ...obliques(0), ...obliques(1), ...ENTOUR, ...CADRE, ...MOTEUR, ...POMPES];
const AVANT = [...PLATEAU, ...GLIS, ...DOS, ...POUTRES, ...APPUI, ...TABLES];
/** Peigne du cadre avant : deux rangs, pour que les nappes des deux bancs se croisent sans se toucher. */
const XP = 2.725, Y1 = 1.124, Y2 = 1.152;
const VOIE = { ext: [-0.052, -0.03], app: [-0.006, 0.018], ret: [-0.075, -0.057], cen: [0.175, 0.193] };
/** Entretoise de la glissière : second appui, devant le mât. */
const XE = 3.075, YE = 1.0445, VE = { faisceau: -0.27, ret: [-0.335, -0.353], ext: [0.27, 0.292], app: [0.316, 0.34], cen: [0.5, 0.518] };
/** Départ au dos d'un banc : le boyau sort droit, puis tombe un peu. */
const dos = (k, i, v, l = 0.12, h = 0.015) => { const q = priseBanc(k, i, v); return q.p.clone().addScaledVector(q.d, l).add(V([0.02, -h, 0])).toArray(); };

export function boyauxMat() {
  const g = G(), fr = 'Banc de forage', ms = 'Banc de mise en place';
  // ---- faisceau de la tête et de l'avance : banc de forage → platine de jonction 23 du mât
  // La rotation (tranche 7) alimente les deux moteurs en parallèle, comme sur la 5200 : un té par orifice.
  const L = [
    { i: 6, v: 'a', id: 'rot-ga', nom: 'Rotation, moteur gauche, voie A', t: 3 }, { i: 6, v: 'b', id: 'rot-gb', nom: 'Rotation, moteur gauche, voie B', t: 2 },
    { i: 6, v: 'a', id: 'rot-da', nom: 'Rotation, moteur droit, voie A', t: 0, c: 1 }, { i: 6, v: 'b', id: 'rot-db', nom: 'Rotation, moteur droit, voie B', t: 1, c: 1 },
    { i: 5, v: 'a', id: 'av-a', nom: 'Avance, montée' }, { i: 5, v: 'b', id: 'av-b', nom: 'Avance, descente' }];
  const tes = ['a', 'b'].map((v) => te(priseBanc(1, 6, v), dirBanc(1, [0, 1, 0]), R6)); g.add(...tes.map((t) => t.o));
  g.add(faisceau(L.map(({ i, v, id, nom, c }, j) => ({ de: i < 6 ? priseBanc(1, i, v) : tes[j % 2][c ? 'cote' : 'axe'], versA: c ? dirBanc(1, [v === 'a' ? 0.2 : 0.45, 0, -1]) : null, a: consoleBas(j), circuit: [id, nom, `${fr}, tranche ${i + 1}`, 'Platine de jonction du mât'] })), R6,
    { p: [1.93, 1.15, 0.2], d: [0.75, -0.35, -0.5] }, { p: mm([-0.068, 1.80, -0.41]), d: [0, -1, 0] },
    { via: [[2.12, 1.07, 0.1], [2.4, 1.07, 0.05], [XP, 1.165, 0.0], [XE, 1.09, VE.faisceau], [3.36, 1.12, -0.52], mm([-0.08, 1.3, -0.47])], colliers: [[XP, Y2 + 0.026, 0.0], [XE, YE + 0.05, VE.faisceau]], boites: AVANT, mou: 1.05, gaineDe: 0.05, gaineA: 0.97 }));
  g.add(T(S.shell(0.0385, 0.0352, 0.022, 'zinc', { axis: 'x', seg: 28 }), [XP, Y2 + 0.026, 0]), T(S.shell(0.0385, 0.0352, 0.022, 'zinc', { axis: 'x', seg: 28 }), [XE, YE + 0.05, VE.faisceau]), bloc(XE - 0.011, XE + 0.011, YE, YE + 0.014, VE.faisceau - 0.014, VE.faisceau + 0.014, 'zinc'));
  // équerre du cadre avant, peigne à deux rangs ; brides de l'entretoise de la glissière
  g.add(bloc(XP - 0.024, XP - 0.018, 1.055, 1.112, -0.12, 0.235, 'red', 0.001), bloc(XP - 0.024, XP + 0.02, 1.107, 1.112, -0.12, 0.235, 'red', 0.001), vis([[XP - 0.024, 1.075, -0.1], [XP - 0.024, 1.075, 0.21]], 0.0095, { axis: '-x' }));
  g.add(peigne(XP, [...VOIE.ext, ...VOIE.app].map((z) => [z, Y1, R6]), 1.1125), peigne(XP, VOIE.cen.map((z) => [z, Y1, R4]), 1.1125), peigne(XP, VOIE.ret.map((z) => [z - 0.012, Y2 - 0.006, R4]), Y2 - 0.017));
  g.add(bloc(XP - 0.012, XP + 0.012, 1.112, Y2 - 0.022, -0.115, -0.106, 'zinc'), bloc(XP - 0.012, XP + 0.012, 1.112, Y2 - 0.022, 0.04, 0.049, 'zinc'), bloc(XP - 0.013, XP + 0.013, Y2 - 0.022, Y2 - 0.017, -0.118, 0.049, 'zinc', 0.001), bloc(XP - 0.01, XP + 0.01, Y2 - 0.018, Y2 - 0.011, -0.012, 0.012, 'zinc'));
  g.add(peigne(XE, VE.ret.map((z) => [z, YE + 0.026, R4]), YE + 0.005), peigne(XE, [...VE.ext, ...VE.app].map((z) => [z, YE + 0.026, R6]), YE + 0.005), peigne(XE, VE.cen.map((z) => [z, YE + 0.026, R4]), YE + 0.005));
  CONSOLE.forEach(([x, z]) => g.add(traversee(mm([x, 1.985, z]), [0, 1, 0], R6)));
  // ---- platine → moteurs de rotation, en anse à gauche du mât (photo de la tête)
  // Rotation en 1/2 po, plus grosse que l'avance : une seule courbe, liée en paquet au-dessus de la platine, qui s'ouvre vers les
  // moteurs et y redescend droit. Les deux du moteur droit passent par-dessus le joint tournant, un peu plus haut.
  const RT = 0.0115, PQ = [[0.016, -0.016], [0.016, 0.016], [-0.016, -0.016], [-0.016, 0.016]], lt = L.slice(0, 4).map(({ id, nom, t }, j) => {
    const q = priseTete[t], dr = j > 1, k = j % 2, [px, pz] = PQ[j], [cx, cz] = CONSOLE[j], z = q.p.z;
    const m = simple(consoleHaut(j), q, RT, [id, nom, 'Platine de jonction du mât', dr ? 'Moteur de rotation droit' : 'Moteur de rotation gauche'], { versB: [0, 1, 0], fixe: true, mat: k ? C.boyauMat : 'hose', via: dr
      ? [mm([0.03 + px, 2.27 - pz, -0.4 + pz]), mm([0.17 + px, 2.42 - pz, -0.345 + pz]), mm([0.36, 2.475 + k * 0.022, -0.14 + pz]), mm([0.52 + k * 0.012, 2.40 + k * 0.03, 0.08 + (z - 0.2) * 0.8]), mm([0.645, 2.2, z - 0.004])]
      : [mm([0.03 + px, 2.27 - pz, -0.4 + pz]), mm([0.17 + px, 2.395 - pz, -0.355 + pz]), mm([0.36, 2.40 + k * 0.024, -0.3 + pz * 0.8]), mm([0.545 + k * 0.012, 2.26 + k * 0.03, z - 0.03]), mm([0.648, 2.08, z - 0.004])] });
    g.add(m); return m.userData.ligne;
  });
  g.add(sangle(lt.map((q) => [q, RT]), mm([0.045, 2.29, -0.39]), 0.024));
  // ---- platine → vérin d'avance
  g.add(simple(consoleHaut(4), priseAvance[1], R5, ['av-a', L[4].nom, 'Platine de jonction du mât', "Vérin d'avance, haut"], { versA: [0.8, 1, 0.25], versB: [0, 1, 0], via: [mm([0.13, 2.24, -0.29]), mm([0.17, 2.32, -0.14])], mou: 1.0, raide: 0.8, courbe: 20, boites: [...POUTRES, ...CHARIOT] }));
  g.add(simple(consoleHaut(5), priseAvance[0], R5, ['av-b', L[5].nom, 'Platine de jonction du mât', "Vérin d'avance, bas"], { versA: [0.35, 0.3, -1], versB: [0, 0, -1], via: [mm([0.03, 2.08, -0.58]), mm([0.09, 1.98, -0.6]), mm([0.12, 1.82, -0.6]), mm([0.12, 1.68, -0.6]), mm([0.13, 1.4, -0.54]), mm([0.16, 1.12, -0.36])], mou: 1.03, boites: [...POUTRES, ...CHARIOT] }));
  // ---- tables : plaque de retenue (deux vérins à gauche), fourrure de centrage (à droite)
  // Retenue : bridée au flanc de la poutre gauche, puis couchée vers sa table. Centrage et bas de l'appui : sanglés au fût du vérin d'appui.
  const cF = [0, 1].map((j) => [3.715 + j * 0.02, 0.86, -0.3435]), AP = [X0 - 0.07, 0.51], RS = 0.0505;
  const cS = (k) => { const a = rad([82, 102, 126][k]), R = RS + 0.003 + (k === 2 ? R6 : R4); return [AP[0] + R * Math.cos(a), 0.8, AP[1] + R * Math.sin(a)]; };
  g.add(bloc(3.70, 3.75, 0.848, 0.872, -0.3322, -0.3262, 'zinc', 0.0008), ...cF.map((c) => T(S.shell(R4 + 0.0026, R4, 0.02, 'zinc', { seg: 18 }), c)), vis([[3.725, 0.86, -0.3322]], 0.0079, { axis: '-z' }));
  g.add(T(S.shell(RS + 0.0026, RS, 0.018, 'zinc', { seg: 40 }), [AP[0], 0.8, AP[1]]), ...[0, 1, 2].map((k) => T(S.shell((k === 2 ? R6 : R4) + 0.0026, k === 2 ? R6 : R4, 0.018, 'zinc', { seg: 18 }), cS(k))));
  ['a', 'b'].forEach((v, j) => {
    const q = te(priseRetenue(-1, j), priseRetenue(1, j).p.clone().sub(priseRetenue(-1, j).p), R4), V1 = v.toUpperCase(), id = `ret-${v}`, nom = `Plaque de retenue, voie ${V1}`, w = q.cote.d.clone().negate(); g.add(q.o);
    g.add(simple(priseBanc(1, 1, v), q.axe, R4, [id, nom, `${fr}, tranche 2`, 'Table gauche, vérin de retenue'], { via: [dos(1, 1, v), [2.1, 0.93, 0.2 - j * 0.02], [2.4, 0.97, 0.1 - j * 0.018], [XP, Y2 - 0.006, VOIE.ret[1 - j] - 0.012], [XE, YE + 0.026, VE.ret[j]], [3.34, 1.06, -0.44 - j * 0.012], [3.52, 1.03, -0.425 - j * 0.004], [3.66, 0.985, -0.372 - j * 0.004], cF[j], [3.74 + j * 0.02, 0.68, -0.35], [3.83 + j * 0.02, 0.555, -0.37 + j * 0.012], [3.95, 0.515, -0.345 + j * 0.02]], versB: [-0.8, 0.1, -0.6], colliers: [[XP, Y2 - 0.006, VOIE.ret[1 - j] - 0.012], [XE, YE + 0.026, VE.ret[j]], cF[j]], mou: 1.005, boites: AVANT }));
    g.add(simple(q.cote, priseRetenue(1, j), R4, [id, nom, 'Vérin de retenue intérieur', 'Vérin de retenue extérieur', '-pont'], { versB: w, mou: 1.02 }));
    g.add(simple(priseBanc(1, 3, v), priseCentreur(j), R4, [`cen-${v}`, `Fourrure de centrage, voie ${V1}`, `${fr}, tranche 4`, 'Table droite, vérin de centrage'], { via: [dos(1, 3, v), [2.12, 1.0, 0.25 - j * 0.02], [2.4, 1.0, 0.2 - j * 0.018], [XP, Y1, VOIE.cen[j]], [XE, YE + 0.026, VE.cen[j]], [3.33, 1.09, 0.56 + j * 0.018], [3.52, 1.05, 0.592 + j * 0.012], cS(j ? 1 : 0), [3.665 + j * 0.02, 0.64, 0.64], [3.74 + j * 0.02, 0.53, 0.628], [3.86 + j * 0.01, 0.465, 0.545 - j * 0.012], [4.0, 0.443, 0.43 - j * 0.02]], versB: [-0.75, 0.1, 0.66], colliers: [[XP, Y1, VOIE.cen[j]], [XE, YE + 0.026, VE.cen[j]], cS(j ? 1 : 0)], mou: 1.005, boites: AVANT }));
    // ---- banc de mise en place → vérin d'extension et vérin d'appui du mât
    const col = (n) => [[XP, Y1, VOIE[n][j]], [XE, YE + 0.026, VE[n][j]]], [e0, e1] = col('ext'), [a0, a1] = col('app');
    g.add(simple(priseBanc(0, 5, v), priseExtension[j], R6, [`ext-${v}`, `Extension du mât, voie ${V1}`, `${ms}, tranche 6`, "Vérin d'extension du mât"], { versB: j ? [-1, 0, 0] : [0, 1, 0], via: [dos(0, 5, v), [2.2, 1.03, -0.16 + j * 0.02], [2.42, 1.0, -0.08 + j * 0.02], e0, e1, ...(j ? [[3.25, 1.2, 0.54]] : [[3.38, 1.1, 0.58], [3.47, 1.0, 0.585]])], colliers: [e0, e1], mou: 1.005, boites: AVANT }));
    g.add(simple(priseBanc(0, 4, v), priseAppui[j], R6, [`app-${v}`, `Vérin d'appui, voie ${V1}`, `${ms}, tranche 5`, "Vérin d'appui du mât"], j
      ? { versB: [0, 0, 1], via: [dos(0, 4, v), [2.2, 0.97, -0.14], [2.42, 0.98, -0.02], a0, a1, [3.4, 1.12, 0.62], [3.62, 1.35, 0.6], [3.646, 1.6, 0.58], [3.646, 2.5, 0.58], [3.66, 2.85, 0.635], [3.74, 3.0, 0.63]], colliers: [a0, a1, mm([-0.07, 1.55, 0.5715]), mm([-0.07, 2.4, 0.5715])], mou: 1.003, boites: AVANT }
      : { versB: [0, 0, 1], via: [dos(0, 4, v), [2.2, 0.97, -0.16], [2.42, 0.98, -0.04], a0, a1, [3.32, 1.12, 0.5], [3.48, 1.13, 0.585], [3.585, 1.0, 0.59], cS(2), [3.63, 0.62, 0.63], [3.66, 0.46, 0.668], [3.735, 0.385, 0.665]], colliers: [a0, a1, cS(2)], mou: 1.005, boites: AVANT }));
  });
  for (const y of [1.55, 2.4]) g.add(T(S.shell(0.0545, 0.0506, 0.014, 'zinc', { seg: 40 }), mm([-0.07, y, 0.51])), T(S.shell(R6 + 0.003, R6, 0.014, 'zinc', { seg: 18 }), mm([-0.07, y, 0.5715])));
  // ---- air comprimé : arrivée sur la plaque → anneau de la platine 23 → joint tournant de la tête (boucle grise)
  // La boucle grise part de la sortie du filtre à air (F11 rep. 7), longe le bord gauche de la plaque, puis monte au mât (départ supposé)
  // À plat sur la plaque dans deux colliers, il monte d'un trait au coin du cadre avant, bridé là, puis rejoint l'anneau de la platine
  // par l'extérieur du faisceau et retombe d'une seule arche sur le joint tournant.
  const RA = 0.024, yA = HP + RA + 0.0105, bA = [[1.12, yA, -0.785], [1.95, yA, -0.785]], bC = [2.76, 1.13, -0.79], bM = mm([-0.075, 1.985, -0.56]);
  const air = simple(priseSortieAir(), priseAir(), RA, ['air', 'Air comprimé', 'Filtre à air du réservoir', 'Joint tournant de la tête'], { mat: C.air, fixe: true, via: [[0.52, 1.1, -0.715], [0.66, 0.89, -0.765], [0.84, yA + 0.004, -0.785], [0.98, yA, -0.785], ...bA, [2.12, yA + 0.004, -0.785], [2.32, 0.862, -0.787], [2.54, 1.01, -0.79], bC, [2.98, 1.185, -0.782], [3.22, 1.27, -0.75], [3.43, 1.43, -0.69], [3.57, 1.73, -0.615], bM, mm([-0.052, 2.13, -0.563]), mm([0.03, 2.33, -0.575]), mm([0.19, 2.44, -0.56]), mm([0.36, 2.39, -0.5]), mm([0.47, 2.21, -0.4])], radial: 16 });
  g.add(air); const lA = air.userData.ligne;
  for (const c of bA) g.add(collierLarge(surLigne(lA, c), RA, [0, -1, 0]));
  // Chaise soudée sur la traverse haute du cadre avant : selle dans l'axe du boyau, deux joues jusqu'à la traverse (forme supposée)
  { const q = surLigne(lA, bC), y = -RA - 0.008; g.add(collierLarge(q, RA, [0, -1, 0], { sous: [bloc(-0.03, 0.03, y - 0.008, y, -0.066, 0.066, 'red', 0.001), ...[-1, 1].flatMap((k) => [bloc(-0.026, 0.026, y - 0.055, y - 0.006, k * 0.04 - 0.004, k * 0.04 + 0.004, 'red', 0.001), soud([[-0.025, y - 0.0095, k * 0.046], [0.025, y - 0.0095, k * 0.046]], 0.006)])] })); }
  return g;
}

export function boyauxRaccordement({ RESERVOIR: RS, STABILISATEURS: ST, GLISSIERE: GLS, CONSOLE: CO }) {
  const g = G(), pp = (k) => prisePompe(k), ms = 'Banc de mise en place', fr = 'Banc de forage', c90 = { raccordB: { coude: 90 } };
  // ---- aspirations : bagues du flanc droit du réservoir → pompes
  g.add(simple(RS.aspiration2, pp('aspi71'), 0.024, ['aspiration-1', 'Aspiration, grosse pompe', 'Réservoir, bague 2 po', 'Pompe principale'], { versA: [1, 0, 0.45], versB: [-1, 0, 0.35], fixe: true, via: [[0.56, 0.862, 0.79], [0.665, 0.85, 0.7], [0.66, 0.875, 0.52], [0.68, 0.92, 0.4]], mou: 1.0, boites: PLATEAU.slice(0, -1), radial: 14 }));
  g.add(simple(RS.aspiration112, pp('aspi28'), 0.0205, ['aspiration-2', 'Aspiration, petite pompe', 'Réservoir, bague 1 1/2 po', 'Pompe auxiliaire'], { versA: [1, 0, 1], versB: [-1, 0, 0.35], fixe: true, via: [[0.46, 0.93, 0.83], [0.63, 0.955, 0.79], [0.76, 0.945, 0.58]], boites: PLATEAU.slice(0, -1), radial: 14 }));
  // ---- refoulements : pompes → pied du banc de forage, tête du banc de mise en place (bridé au poteau central du toit)
  g.add(simple(pp('ref71'), priseBanc(1, 'P'), 0.0165, ['pression-1', 'Pression, banc de forage', 'Pompe principale', fr], { versA: [1, 0, -0.25], raccordA: { coude: 90 }, versB: [-1, 0, -0.3], via: [[1.38, 1.12, 0.37], [1.5, 0.98, 0.35], [1.6, 0.88, 0.34]], mou: 1.0, courbe: 9, boites: PLATEAU }));
  const cP = [1.602, 1.15, 0.0405];
  g.add(simple(pp('ref28'), priseBanc(0, 'P2'), 0.0125, ['pression-2', 'Pression, banc de mise en place', 'Pompe auxiliaire', ms], { versA: [1, 0, -0.25], raccordA: { coude: 90 }, via: [[1.36, 1.1, 0.5], [1.5, 1.08, 0.24], cP, [1.72, 1.24, -0.12]], colliers: [cP], mou: 1.0, courbe: 10, boites: PLATEAU }));
  g.add(T(S.shell(0.0153, 0.0126, 0.02, 'zinc', { axis: 'x', seg: 20 }), cP), bloc(1.592, 1.612, 1.115, 1.185, 0.0254, 0.0292, 'zinc', 0.001), vis([[1.602, 1.174, 0.0292], [1.602, 1.126, 0.0292]], 0.0064, { axis: 'z' }));
  // ---- retours : pieds des bancs → collecteur 32 et filtre 29 de la bague 1 1/4 po ; bride 1/2 po du flanc gauche
  g.add(simple(priseBanc(1, 'T'), priseCollecteur(4), 0.0175, ['retour-1', 'Retour, banc de forage', fr, 'Collecteur de retour'], { versA: [-1, 0, -0.2], via: [[1.75, 0.82, 0.32], [1.6, 0.8, 0.4], [1.3, 0.8, 0.47], [0.92, 0.8, 0.5], [0.76, 0.87, 0.53], [0.68, 1.05, 0.56]], mou: 1.0, courbe: 9, boites: [...PLATEAU, ...CUVE] }));
  g.add(simple(priseBanc(0, 'T'), RS.bride12, 0.0125, ['retour-2', 'Retour, banc de mise en place', ms, 'Réservoir, bride du flanc gauche'], { versA: [-1, -0.25, 0], versB: [1, -0.25, 0], via: [[1.8, 0.81, -0.31], [1.7, 0.794, -0.41], [1.55, 0.794, -0.575], [1.36, HP + 0.0125, -0.66], [0.98, HP + 0.0125, -0.66], [0.8, 0.8, -0.655], [0.62, 0.9, -0.62], [0.45, 1.03, -0.575]], colliers: [[1.36, HP + 0.0125, -0.66], [0.98, HP + 0.0125, -0.66]], mou: 1.0, boites: PLATEAU }));
  for (const x of [1.36, 0.98]) g.add(peigne(x, [[-0.66, HP + 0.0125, 0.0125]], HP + 0.0022));
  // ---- glissière : vérin de translation, sous le cadre
  [['gauche', 'a', 0.34], ['droite', 'b', -0.34]].forEach(([k, v, z]) => { const c = [2.4, HP + R4, z > 0 ? 0.1 : -0.13]; g.add(simple(priseBanc(0, 1, v), GLS[k], R4, [`gli-${v}`, `Translation du mât, voie ${v.toUpperCase()}`, `${ms}, tranche 2`, 'Vérin de translation de la glissière'], { via: z > 0 ? [dos(0, 1, v, 0.1, 0.04), [2.12, 0.8, -0.13], c, [2.55, 0.83, 0.3], [2.7, 0.88, 0.4]] : [dos(0, 1, v, 0.1, 0.04), [2.2, 0.79, -0.2], c, [2.55, 0.81, -0.3], [2.7, 0.88, -0.4]], colliers: [c], mou: 1.0, boites: PLATEAU })); });
  // ---- stabilisateurs : une tranche par vérin
  const st = (k, i, nom, via, vers, col = () => []) => ['haut', 'bas'].forEach((h, j) => {
    const dst = ST[k][h]; g.add(simple(priseBanc(0, i, j ? 'b' : 'a'), dst, R4, [`stab-${k}-${h}`, `Stabilisateur ${nom}, ${j ? 'montée' : 'descente'}`, `${ms}, tranche ${i + 1}`, `Vérin stabilisateur ${nom}`], { versB: j && k.startsWith('avant') ? [0, 1, 0] : vers, via: [dos(0, i, j ? 'b' : 'a', 0.1, 0.04), ...via(j)], colliers: col(j), mou: 1.0, boites: PLATEAU, fixe: j === 1 && k.startsWith('avant') }));
  });
  // Avant : les deux boyaux vont ensemble, au-dessus de la chenille, au vérin ; celui du bas tombe droit derrière le fût, dehors, sur un coude.
  const avant = (s, j) => (j ? [[2.58, 0.803, s * 0.82], [2.69, 0.822, s * 0.95], [2.785, 0.795, s * 1.028], [2.829, 0.72, s * 1.046], [2.838, 0.58, s * 1.037], [2.8385, 0.48, s * 1.035]] : [[2.6, 0.803, s * 0.85], [2.7, 0.845, s * 0.985]]);
  const zD = (j) => -0.171 - j * 0.018, zG = (j) => 0.132 + j * 0.018;
  st('avantD', 0, 'avant gauche', (j) => [[2.2, 0.79, -0.21 - j * 0.018], [2.4, HP + R4, zD(j)], [2.5, 0.79, -0.42 + j * 0.018], ...avant(-1, j)], null, (j) => [[2.4, HP + R4, zD(j)]]);
  st('avantG', 2, 'avant droit', (j) => [[2.14, 0.8, -0.1 + j * 0.018], [2.4, HP + R4, zG(j)], [2.47, 0.79, 0.45], ...avant(1, j)], null, (j) => [[2.4, HP + R4, zG(j)]]);
  g.add(peigne(2.4, [-0.189, -0.171, -0.13].map((z) => [z, HP + R4, R4]), HP + 0.0022), peigne(2.4, [0.1, 0.132, 0.15].map((z) => [z, HP + R4, R4]), HP + 0.0022));
  const attache = (s) => [0.345, 0.655, s * 0.6905];   // le boyau du bas est lié au fût du vérin
  const tour = (s, j) => (j ? [[0.7, 0.8, s * 0.745], [0.58, 0.815, s * 0.745], [0.44, 0.78, s * 0.735], attache(s), [0.265, 0.45, s * 0.68]] : [[0.7, 0.8, s * 0.735], [0.6, 0.83, s * 0.74], [0.42, 0.82, s * 0.76], [0.27, 0.76, s * 0.775]]);
  for (const s of [1, -1]) g.add(T(S.shell(0.0592, 0.0572, 0.014, 'zinc', { seg: 36 }), [0.39, 0.655, s * 0.645]), T(S.shell(R4 + 0.002, R4, 0.014, 'zinc', { seg: 16 }), attache(s)));
  st('arriereD', 3, 'arrière gauche', (j) => [[1.8, 0.8, -0.2 - j * 0.018], [1.68, 0.79, -0.5 - j * 0.018], [1.5, 0.79, -0.72 - j * 0.018], [1.3, 0.79, -0.742 - j * 0.018], [0.98, 0.79, -0.742 - j * 0.018], [0.76, 0.79, -0.742 - j * 0.018], ...tour(-1, j)], [0, 0, -1], (j) => [[1.36, HP + R4, -0.742 - j * 0.018], [0.98, HP + R4, -0.742 - j * 0.018], ...(j ? [attache(-1)] : [])]);
  st('arriereG', 6, 'arrière droit', (j) => [[1.78, 1.0, -0.12 + j * 0.018], [1.74, 0.8, 0.06 + j * 0.018], [1.62, 0.79, 0.115 + j * 0.018], [1.42, 0.79, 0.132 + j * 0.018], [1.0, 0.79, 0.15 + j * 0.018], [0.85, 0.79, 0.35 + j * 0.018], [0.78, 0.79, 0.65 + j * 0.018], ...tour(1, j)], [0, 0, 1], (j) => [[1.42, HP + R4, 0.132 + j * 0.018], [1.0, HP + R4, 0.15 + j * 0.018], ...(j ? [attache(1)] : [])]);
  for (const [x, z] of [[1.36, -0.751], [0.98, -0.751], [1.42, 0.141], [1.0, 0.159]]) g.add(bride(x, z));
  // ---- pompe à eau : tranche 5 du banc de forage (étiquette WATER PUMP) → moteur hydraulique, par la plaque puis devant le réservoir
  ['a', 'b'].forEach((v, j) => { const z = 0.24 + j * 0.018, c = [[1.42, HP + R4, z], [1.0, HP + R4, z]]; g.add(simple(priseBanc(1, 4, v), priseEau(j), R4, [`eau-${v}`, `Moteur de la pompe à eau, voie ${v.toUpperCase()}`, `${fr}, tranche 5`, 'Pompe à eau, moteur hydraulique'], { via: [dos(1, 4, v, 0.1, 0.04), [1.74, 0.84, 0.22 + j * 0.018], [1.6, 0.79, z], ...c, [0.86, 0.79, z - 0.02], [0.73, 0.9, 0.2 + j * 0.012], [0.67, 1.15, 0.13 + j * 0.01], [0.64, 1.35, 0.09]], colliers: c, mou: 1.0, boites: [...PLATEAU, ...CUVE] })); });
  for (const x of [1.42, 1.0]) g.add(bride(x, 0.249));
  // ---- translation : distributeur 16 du capot → moteurs de chenille, brides sur les deux plaques taraudées de la face avant
  // du réservoir, puis descente dans le châssis entre le réservoir et la plaque (chemin supposé)
  const zt = (n) => -0.175 + n * 0.0235, f1 = (n) => [0.392, 1.214, zt(n)], f2 = (n) => [0.519, 0.872, zt(n)];
  const haut = (n) => [[0.02, 1.6, zt(n) - 0.02], [0.2, 1.565, zt(n)], [0.302, 1.49, zt(n)], f1(n), f2(n)];
  [[0, 1, 'droite'], [1, -1, 'gauche']].forEach(([k, s, nom]) => [0, 1].forEach((j) => { const n = 2 * k + j; g.add(simple(priseTrans(k, j), prise([j ? 0.9039 : 0.863, 0.439, s * 0.2825], [0, 0, -s]), R4, [`trans-${s > 0 ? 'd' : 'g'}-${'ab'[j]}`, `Chenille ${nom}, voie ${'AB'[j]}`, 'Distributeur de translation', `Moteur de la chenille ${nom}`], { versA: [1, 0, 0], via: [...haut(n), [0.572, 0.735, zt(n) * 0.9], [0.625, 0.58, zt(n) * 0.5 + s * 0.03], [0.72, 0.46, s * (0.06 + j * 0.02)], [0.82, 0.43, s * (0.12 + j * 0.02)]], colliers: [f1(n), f2(n)], mou: 1.0, boites: CUVE })); }));
  g.add(simple(priseBanc(0, 'P'), priseTransP(), R5, ['trans-p', 'Pression, translation', ms, 'Distributeur de translation'], { versA: [-0.6, -1, 0], versB: [1, 0, 0], via: [[1.86, 0.81, -0.2], [1.74, 0.79, 0.03], [1.62, 0.79, 0.096], [1.45, 0.79, 0.09], [1.0, 0.79, 0.09], [0.8, 0.8, 0.05], [0.62, 0.87, -0.02], [0.49, 1.02, -0.055], f1(5), [0.302, 1.49, zt(5)], [0.2, 1.57, zt(5)], [0.0, 1.59, zt(5)]], colliers: [[1.0, HP + R5, 0.09], f1(5)], mou: 1.0, boites: [...PLATEAU, ...CUVE] }));
  g.add(simple(priseTransT(), priseCollecteur(1), R6, ['trans-t', 'Retour, translation', 'Distributeur de translation', 'Collecteur de retour'], { versA: [1, 0, 0], via: [...haut(4).slice(0, 4), [0.47, 1.02, -0.05], [0.58, 0.89, 0.08], [0.64, 0.86, 0.28], [0.6, 0.94, 0.48], [0.52, 1.14, 0.565]], colliers: [f1(4)], mou: 1.0, boites: [...PLATEAU, ...CUVE] }));
  g.add(T(S.shell(R5 + 0.0025, R5, 0.014, 'zinc', { axis: 'x', seg: 18 }), [1.0, HP + R5, 0.09]), bloc(0.993, 1.007, HP, HP + 0.0022, 0.076, 0.118, 'zinc'), vis([[1.0, HP + 0.0022, 0.11]], 0.0064));
  // brides à six colliers sur les plaques 10061613, dans le plan de la face avant (20,3° de la verticale)
  for (const [c, N] of [[f1, 6], [f2, 4]]) { const q = G(bloc(-0.011, 0.011, -0.013, -0.009, zt(0) - 0.02, zt(N - 1) + 0.022, 'zinc', 0.0008), ...[0, 1, 2, 3, 4, 5].slice(0, N).map((n) => T(S.shell((n > 3 ? R6 : R4) + 0.0026, n > 3 ? R6 : R4, 0.02, 'zinc', { axis: 'x', seg: 16 }), [0, 0, zt(n)])), vis([[0, -0.009, zt(0) - 0.0135], [0, -0.009, zt(N - 1) + 0.0175]], 0.0064)); g.add(T(G(q), [c(0)[0], c(0)[1], 0], [0, 0, -rad(90 - 20.3)])); }
  // ---- orifices libres : bouchons (avance lente, air, tête du banc de forage, pied et drains du réservoir, collecteur)
  g.add(...['a', 'b'].flatMap((v) => [0, 2].map((i) => bouchon(priseBanc(1, i, v), R4))), bouchon(priseBanc(1, 'P2'), R6), ...[0, 2, 3, 5].map((k) => bouchon(priseCollecteur(k), R6)));
  // ---- câble de console : presse-étoupe du pupitre arrière → arceau du châssis → passe-câble de la plaque → coffret
  g.add(simple(CO.cable, PRISE_COFFRET(), 0.0075, ['cable-console', 'Câble de commande', 'Console arrière', 'Coffret de mise en place'], { mat: 'rubber', matRaccord: 'black', via: [[-0.02, 0.42, 0.08], [0.3, 0.40, -0.05], [0.8, 0.46, -0.18], [1.19, 0.485, -0.24], [1.45, 0.54, -0.36], [1.6, 0.68, -0.432], [1.61, 0.80, -0.44], [1.72, 0.79, -0.58], [1.98, 0.79, -0.645], [2.12, 0.83, -0.62]], colliers: [[1.605, 0.765, -0.433]], mou: 1.0, boites: [...PLT, ...PLATEAU.slice(3)] }));
  return g;
}
