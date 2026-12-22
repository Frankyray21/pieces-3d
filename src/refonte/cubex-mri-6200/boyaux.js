// Boyaux de la 6200 (rep. 12 : mât ; rep. 16 : raccordement et câble de console). Chaque boyau va d'une prise réelle à une
// autre (../_commun/raccords.js). Le banc de forage (droite) sert la tête, l'avance et les tables ; le banc de mise en
// place (gauche) sert les stabilisateurs, la glissière, l'appui et l'extension du mât.
import { S, THREE, G, T, rr, ty, vis, tourne, versAxe, V, PI, rad, C, MAT, mm, CONSOLE, consoleBas, consoleHaut, priseBanc, prisePompe, priseTete, priseAir, priseAvance, priseAppui, priseExtension, priseRetenue, priseCentreur, PRISE_COFFRET, PLAQUE, POSE } from './organes.js';
import { prise, raccord, corde, gaine } from '../_commun/raccords.js';
import TRACES from './traces.js';

const R4 = 0.007, R6 = 0.009;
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
/** Bride double vissée à la plaque : deux colliers côte à côte sur une patte. */
const bride = (x, z) => G(T(S.box(0.016, 0.0022, 0.07, 'zinc', { r: 0.0008 }), [x, HP + 0.0011, z]), ...[1, -1].flatMap((s) => [T(S.shell(R4 + 0.0024, R4 + 0.0002, 0.014, 'zinc', { axis: 'x', seg: 18 }), [x, HP + R4, z + s * 0.009]), T(S.nut(0.0095, 0.005, 'zinc'), [x, HP + 0.0045, z + s * 0.027])]));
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
  const pas = 0.026, N = Math.round(((gaineA - gaineDe) * L) / pas), M = N * 10, P0 = [], I = [];
  for (let i = 0; i <= M; i++) {
    const s = gaineDe + ((gaineA - gaineDe) * i) / M, q = c.getPointAt(s), t = c.getTangentAt(s), f = Math.min(K - 1e-6, s * K), k = Math.floor(f), U = rep[k][1].clone().lerp(rep[k + 1][1], f - k).addScaledVector(t, 0); U.addScaledVector(t, -U.dot(t)).normalize();
    const W = new THREE.Vector3().crossVectors(t, U), an = (i / 10) * 2 * PI, d = U.multiplyScalar(Math.cos(an)).addScaledVector(W, Math.sin(an));
    for (const [e, h] of [[-0.0075, 0.0012], [-0.0065, 0.0032], [0.0065, 0.0032], [0.0075, 0.0012]]) { const v = q.clone().addScaledVector(d, Rg + h).addScaledVector(t, e); P0.push(v.x, v.y, v.z); }
    if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j, b = a + 4; I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); geo.setIndex(I); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, C.spirale));
  return g;
}
/** Boyau entre deux prises : raccords aux deux bouts, corde pesante entre les deux, circuit étiqueté. */
function simple(A, B, r, circuit, { versA = null, versB = null, raccordA = {}, raccordB = {}, mat = 'hose', matRaccord = 'zinc', radial = r > 0.0125 ? 12 : 8, pas = r > 0.0125 ? 2.1 : 3, ...o } = {}) {
  const a = raccord(A, r, { vers: versA, mat: matRaccord, ...raccordA }), b = raccord(B, r, { vers: versB, mat: matRaccord, ...raccordB });
  return G(etiqueter(gaine(ligne(circuit[0] + (circuit[4] || ''), a, b, r, o), r, mat, { radial, pas }), circuit), a.objet, b.objet);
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
const obliques = (k) => { const l = [], q = new THREE.Vector3(); for (const [x0, x1, y0, y1, z0, z1, nx, nz] of [[-0.15, 0.21, 0.926, 0.938, -0.2, 0.006, 9, 5], [-0.15, 0.21, 0.926, 1.454, -0.006, 0.006, 9, 1], [-0.06, 0.06, 0.95, 1.42, -0.19, -0.02, 3, 4], [-0.15, 0.21, 1.442, 1.6, -0.2, 0.006, 9, 5], [-0.075, 0.23, 1.02, 1.39, 0.03, 0.165, 7, 3]]) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const b = [9, -9, 9, -9, 9, -9]; for (const u of [i, i + 1]) for (const w of [j, j + 1]) for (const y of [y0, y1]) { q.set(x0 + ((x1 - x0) * u) / nx, y, z0 + ((z1 - z0) * w) / nz).applyMatrix4(POSE[k]); [q.x, q.y, q.z].forEach((v, m) => { b[2 * m] = Math.min(b[2 * m], v); b[2 * m + 1] = Math.max(b[2 * m + 1], v); }); } l.push(b); } return l; };
const BOSS = [[0.264, -0.558], [0.219, -0.467], [0.503, -0.441], [0.459, -0.35], [0.411, 0.416], [0.448, 0.511], [0.162, 0.512], [0.199, 0.606]].map(([x, z]) => [PLAQUE.x + x - 0.026, PLAQUE.x + x + 0.026, HP - 0.01, HP + 0.083, z - 0.026, z + 0.026]).concat([[0.058, 0.559], [0.017, 0.62], [0.088, 0.639], [-0.162, -0.245], [-0.061, -0.271], [-0.162, -0.169], [-0.061, -0.144], [0.334, 0.644], [0.395, 0.716], ...[-0.74, -0.093, 0.589].flatMap((x) => [[x, -0.794], [x, -0.706]])].map(([x, z]) => [PLAQUE.x + x - 0.02, PLAQUE.x + x + 0.02, HP - 0.01, HP + 0.033, z - 0.02, z + 0.02]));
/** Dessus des chenilles, flancs du châssis, stabilisateurs, pattes du toit. */
const ENTOUR = [1, -1].flatMap((s) => { const e = (x0, x1, y0, y1, z0, z1) => [x0, x1, y0, y1, Math.min(s * z0, s * z1), Math.max(s * z0, s * z1)]; return [e(0.6, 2.93, 0, 0.718, 0.545, 0.854), e(0.535, 3.005, 0.15, 0.62, 0.545, 0.854), e(-0.226, 2.55, 0.32, 0.76, 0.474, 0.497), e(2.55, 2.67, 0.32, 0.86, 0.474, 0.497), e(0.33, 0.45, 0.25, 0.835, 0.585, 0.705), e(0.325, 0.455, 0.33, 0.6, 0.49, 0.6), e(2.9, 3.02, 0.25, 0.945, 0.975, 1.095), e(2.44, 2.53, 0.85, 1.55, 0.43, 0.53), e(2.55, 2.70, 0.9, 1.5, 0.43, 0.53)]; });
const POMPES = [[0.98, 1.24, 0.89, 1.12, 0.08, 0.66]];
const PLATEAU = [PL, [0.65, 0.69, 0.752, HP + 0.006, -0.838, -0.7], [0.65, 0.69, 0.752, HP + 0.006, 0.7, 0.838], ...BOSS, ...obliques(0), ...obliques(1), ...ENTOUR, ...CADRE, ...MOTEUR, ...POMPES];
const AVANT = [...PLATEAU, ...GLIS, ...DOS, ...POUTRES, ...APPUI, ...TABLES];
/** Coude d'arrivée d'air, boulonné à la plaque devant le banc de gauche. */
const AIR = [2.345, HP, -0.765];
function arriveeAir() {
  const [x, y, z] = AIR;
  return G(ty(rr(0.11, 0.11, 0.012, 4, x, z), 0.012, 'zinc', { y: y + 0.006 }), vis([1, -1].flatMap((a) => [1, -1].map((b) => [x + a * 0.04, y + 0.012, z + b * 0.04])), 0.0111), tourne([[0, 0.01], [0.037, 0.01], [0.037, 0.04], [0.033, 0.046], [0.033, 0.062], [0, 0.062]], 'zinc', 'y', [x, y, z], 32));
}

export function boyauxMat() {
  const g = G(), fr = 'Banc de forage', ms = 'Banc de mise en place';
  // ---- faisceau de la tête et de l'avance : banc de forage → platine de jonction 23 du mât
  const L = [
    { i: 6, v: 'a', id: 'rot-ga', nom: 'Rotation, moteur gauche, voie A', t: 3 }, { i: 6, v: 'b', id: 'rot-gb', nom: 'Rotation, moteur gauche, voie B', t: 2 },
    { i: 4, v: 'a', id: 'rot-da', nom: 'Rotation, moteur droit, voie A', t: 0 }, { i: 4, v: 'b', id: 'rot-db', nom: 'Rotation, moteur droit, voie B', t: 1 },
    { i: 5, v: 'a', id: 'av-a', nom: 'Avance, montée' }, { i: 5, v: 'b', id: 'av-b', nom: 'Avance, descente' }];
  g.add(faisceau(L.map(({ i, v, id, nom }, j) => ({ de: priseBanc(1, i, v), a: consoleBas(j), circuit: [id, nom, `${fr}, tranche ${i + 1}`, 'Platine de jonction du mât'] })), R6,
    { p: [2.24, 1.13, 0.40], d: [0.75, -0.45, -0.45] }, { p: mm([-0.068, 1.80, -0.41]), d: [0, -1, 0] },
    { via: [[2.45, 0.97, 0.24], [2.73, 1.16, 0.0], [3.05, 1.12, -0.32], [3.36, 1.12, -0.54], mm([-0.08, 1.3, -0.47])], boites: AVANT, mou: 1.03, gaineA: 0.97 }));
  CONSOLE.forEach(([x, z]) => g.add(traversee(mm([x, 1.985, z]), [0, 1, 0], R6)));
  // ---- platine → moteurs de rotation, en anse à gauche du mât (photo de la tête)
  const dt = [...POUTRES, ...CHARIOT, ...TETE];
  L.slice(0, 4).forEach(({ id, nom, t }, j) => {
    const q = priseTete[t], z = q.p.z, dr = j > 1, k = j % 2;
    g.add(simple(consoleHaut(j), q, R6, [id, nom, 'Platine de jonction du mât', dr ? 'Moteur de rotation droit' : 'Moteur de rotation gauche'], { versA: [0.8, 1, dr ? 0.1 : -0.2], versB: [0, 1, 0], via: [mm([0.1, 2.2 + (j % 2 ? 0 : 0.05), CONSOLE[j][1] + (dr ? 0.04 : -0.02)]), mm([0.34, dr ? 2.36 + k * 0.03 : 2.27 + k * 0.03, dr ? -0.24 : -0.36]), mm([0.6, dr ? 2.3 : 2.17, dr ? z - 0.1 : z - 0.03])], mou: 1.0, raide: 0.9, courbe: 22, boites: dt }));
  });
  // ---- platine → vérin d'avance
  g.add(simple(consoleHaut(4), priseAvance[1], R6, ['av-a', L[4].nom, 'Platine de jonction du mât', "Vérin d'avance, haut"], { versA: [0.8, 1, 0.25], versB: [0, 1, 0], via: [mm([0.13, 2.24, -0.29]), mm([0.17, 2.32, -0.14])], mou: 1.0, raide: 0.8, courbe: 20, boites: [...POUTRES, ...CHARIOT] }));
  g.add(simple(consoleHaut(5), priseAvance[0], R6, ['av-b', L[5].nom, 'Platine de jonction du mât', "Vérin d'avance, bas"], { versA: [0.35, 0.3, -1], versB: [0, 0, -1], via: [mm([0.03, 2.08, -0.58]), mm([0.09, 1.98, -0.6]), mm([0.12, 1.82, -0.6]), mm([0.12, 1.68, -0.6]), mm([0.13, 1.4, -0.54]), mm([0.16, 1.12, -0.36])], mou: 1.03, boites: [...POUTRES, ...CHARIOT] }));
  // ---- tables : plaque de retenue (deux vérins à gauche), fourrure de centrage (à droite)
  ['a', 'b'].forEach((v, j) => {
    const q = te(priseRetenue(-1, j), priseRetenue(1, j).p.clone().sub(priseRetenue(-1, j).p), R4), V1 = v.toUpperCase(), id = `ret-${v}`, nom = `Plaque de retenue, voie ${V1}`, w = q.cote.d.clone().negate(); g.add(q.o);
    g.add(simple(priseBanc(1, 1, v), q.axe, R4, [id, nom, `${fr}, tranche 2`, 'Table gauche, vérin de retenue'], { via: [[2.25, 0.86, 0.38 - j * 0.03], [2.7, 1.13, 0.1 - j * 0.02], [3.05, 1.08, -0.4 - j * 0.02], [3.4, 1.1, -0.6 - j * 0.02], [3.68, 1.0, -0.64 - j * 0.02], [3.95, 0.82, -0.5], [4.09, 0.68, -0.28 + j * 0.03]], mou: 1.01, boites: AVANT }));
    g.add(simple(q.cote, priseRetenue(1, j), R4, [id, nom, 'Vérin de retenue intérieur', 'Vérin de retenue extérieur', '-pont'], { versB: w, mou: 1.02 }));
    g.add(simple(priseBanc(1, 3, v), priseCentreur(j), R4, [`cen-${v}`, `Fourrure de centrage, voie ${V1}`, `${fr}, tranche 4`, 'Table droite, vérin de centrage'], { via: [[2.25, 0.95, 0.44 - j * 0.03], [2.7, 1.13, 0.46 - j * 0.02], [3.05, 1.08, 0.52 - j * 0.02], [3.35, 1.09, 0.66 - j * 0.02], [3.66, 0.95, 0.68 - j * 0.02], [3.86, 0.78, 0.6 - j * 0.02], [4.05, 0.68, 0.42 - j * 0.02], [4.19, 0.64, 0.27 - j * 0.03]], mou: 1.0, boites: AVANT }));
    // ---- banc de mise en place → vérin d'extension et vérin d'appui du mât
    g.add(simple(priseBanc(0, 5, v), priseExtension[j], R6, [`ext-${v}`, `Extension du mât, voie ${V1}`, `${ms}, tranche 6`, "Vérin d'extension du mât"], { versB: j ? [-1, 0, 0] : [0, 1, 0], via: [[2.35, 1.0, -0.33 - j * 0.02], [2.72, 1.14, -0.08 - j * 0.03], [3.05, 1.09, 0.32 - j * 0.03], ...(j ? [[3.25, 1.2, 0.54]] : [[3.38, 1.1, 0.58], [3.47, 1.0, 0.585]])], mou: 1.01, boites: AVANT }));
    g.add(simple(priseBanc(0, 4, v), priseAppui[j], R6, [`app-${v}`, `Vérin d'appui, voie ${V1}`, `${ms}, tranche 5`, "Vérin d'appui du mât"], j
      ? { versB: [0, 0, 1], via: [[2.35, 0.92, -0.38], [2.72, 1.14, -0.14], [3.05, 1.09, 0.24], [3.4, 1.12, 0.62], [3.62, 1.35, 0.6], [3.646, 1.6, 0.58], [3.646, 2.5, 0.58], [3.66, 2.85, 0.635], [3.74, 3.0, 0.63]], colliers: [mm([-0.07, 1.55, 0.5715]), mm([-0.07, 2.4, 0.5715])], mou: 1.003, boites: AVANT }
      : { versB: [0, 0, 1], via: [[2.35, 0.92, -0.4], [2.72, 1.14, -0.17], [3.05, 1.09, 0.2], [3.35, 1.09, 0.64], [3.62, 0.9, 0.71], [3.76, 0.56, 0.72]], mou: 1.01, boites: AVANT }));
  });
  for (const y of [1.55, 2.4]) g.add(T(S.shell(0.0545, 0.0506, 0.014, 'zinc', { seg: 40 }), mm([-0.07, y, 0.51])), T(S.shell(R6 + 0.003, R6, 0.014, 'zinc', { seg: 18 }), mm([-0.07, y, 0.5715])));
  // ---- air comprimé : arrivée sur la plaque → anneau de la platine 23 → joint tournant de la tête (boucle grise)
  g.add(arriveeAir());
  g.add(simple(prise([AIR[0], AIR[1] + 0.062, AIR[2]], [0, 1, 0]), priseAir(), 0.024, ['air', 'Air comprimé', "Arrivée d'air de la plaque", 'Joint tournant de la tête'], { mat: C.air, versA: [1, 0.2, 0.1], via: [[2.72, 1.13, -0.71], [3.05, 1.12, -0.72], [3.42, 1.25, -0.7], mm([-0.09, 1.6, -0.6]), mm([-0.075, 1.985, -0.56]), mm([-0.03, 2.33, -0.585]), mm([0.22, 2.47, -0.64]), mm([0.48, 2.2, -0.52])], mou: 1.0, radial: 16, boites: [...AVANT, ...CHARIOT], colliers: [mm([-0.075, 1.985, -0.56])], raide: 0.6 }));
  return g;
}

export function boyauxRaccordement({ RESERVOIR: RS, STABILISATEURS: ST, GLISSIERE: GLS, CONSOLE: CO }) {
  const g = G(), pp = (k) => prisePompe(k), ms = 'Banc de mise en place', fr = 'Banc de forage', c90 = { raccordB: { coude: 90 } };
  // ---- aspirations : bagues du flanc droit du réservoir → pompes
  g.add(simple(RS.aspiration2, pp('aspi71'), 0.024, ['aspiration-1', 'Aspiration, grosse pompe', 'Réservoir, bague 2 po', 'Pompe principale'], { versA: [1, 0, 0], versB: [-1, 0, 0.35], mou: 1.02, boites: PLATEAU.slice(0, -1), radial: 14 }));
  g.add(simple(RS.aspiration112, pp('aspi28'), 0.0205, ['aspiration-2', 'Aspiration, petite pompe', 'Réservoir, bague 1 1/2 po', 'Pompe auxiliaire'], { versA: [1, 0, 1], versB: [-1, 0, 0.35], via: [[0.37, 0.89, 0.755], [0.6, 0.92, 0.7]], mou: 1.01, boites: PLATEAU.slice(0, -1), radial: 14 }));
  // ---- refoulements : pompes → semelles des bancs
  g.add(simple(pp('ref71'), priseBanc(1, 'P'), 0.0125, ['pression-1', 'Pression, banc de forage', 'Pompe principale', fr], { versA: [1, 0, -0.25], raccordA: { coude: 90 }, versB: [0, 0, -1], ...c90, via: [[1.38, 1.12, 0.37], [1.5, 0.98, 0.33], [1.6, 0.85, 0.29], [1.72, 0.82, 0.27], [1.92, 0.85, 0.27]], mou: 1.0, boites: PLATEAU }));
  g.add(simple(pp('ref28'), priseBanc(0, 'P'), 0.011, ['pression-2', 'Pression, banc de mise en place', 'Pompe auxiliaire', ms], { versA: [1, 0, -0.25], raccordA: { coude: 90 }, versB: [0, 0, 1], ...c90, via: [[1.36, 1.1, 0.53], [1.46, 0.98, 0.45], [1.53, 0.86, 0.28], [1.575, 0.8, 0.05], [1.65, 0.8, -0.2], [1.85, 0.82, -0.285]], mou: 1.0, boites: PLATEAU }));
  // ---- retours : semelles du haut des bancs → réservoir
  g.add(simple(priseBanc(1, 'T'), RS.retour114, 0.015, ['retour-1', 'Retour, banc de forage', fr, 'Réservoir, bague 1 1/4 po'], { versA: [0.3, -1, 0], raccordA: { coude: 90 }, versB: [0, -1, 0], via: [[2.05, 1.0, 0.43], [2.02, 0.82, 0.29], [1.75, 0.8, 0.245], [1.4, 0.8, 0.27], [1.0, 0.8, 0.42], [0.72, 0.86, 0.56], [0.52, 1.0, 0.63], [0.3, 1.15, 0.6]], mou: 1.0, boites: PLATEAU }));
  g.add(simple(priseBanc(0, 'T'), RS.bride12, 0.011, ['retour-2', 'Retour, banc de mise en place', ms, 'Réservoir, bride du flanc gauche'], { versA: [0.3, -1, 0], raccordA: { coude: 90 }, versB: [1, -0.25, 0], via: [[2.1, 1.0, -0.38], [2.06, 0.82, -0.27], [1.78, 0.8, -0.27], [1.62, 0.8, -0.52], [1.42, 0.8, -0.675], [0.85, 0.8, -0.673], [0.62, 0.9, -0.62], [0.45, 1.03, -0.575]], mou: 1.0, boites: PLATEAU }));
  // ---- glissière : vérin de translation, sous le cadre
  [['gauche', 'a', 0.34], ['droite', 'b', -0.34]].forEach(([k, v, z]) => g.add(simple(priseBanc(0, 1, v), GLS[k], R4, [`gli-${v}`, `Translation du mât, voie ${v.toUpperCase()}`, `${ms}, tranche 2`, 'Vérin de translation de la glissière'], { via: z > 0 ? [[2.24, 0.96, -0.37], [2.38, 0.86, -0.2], [2.43, 0.8, 0.05], [2.55, 0.83, 0.3], [2.7, 0.88, 0.4]] : [[2.24, 0.95, -0.38], [2.38, 0.84, -0.34], [2.5, 0.81, -0.36], [2.7, 0.88, -0.4]], mou: 1.0, boites: PLATEAU })));
  // ---- stabilisateurs : une tranche par vérin
  const st = (k, i, nom, via, vers, col = () => []) => ['haut', 'bas'].forEach((h, j) => {
    const dst = ST[k][h]; g.add(simple(priseBanc(0, i, j ? 'b' : 'a'), dst, R4, [`stab-${k}-${h}`, `Stabilisateur ${nom}, ${j ? 'montée' : 'descente'}`, `${ms}, tranche ${i + 1}`, `Vérin stabilisateur ${nom}`], { versB: vers, via: via(j), colliers: col(j), mou: 1.0, boites: PLATEAU }));
  });
  st('avantD', 0, 'avant gauche', (j) => [[2.22, 0.93, -0.39 - j * 0.02], [2.35, 0.82, -0.42 + j * 0.02], [2.46, 0.79, -0.6 + j * 0.018], [2.6, 0.8, -0.85 + j * 0.02], ...(j ? [[2.68, 0.72, -0.98], [2.7, 0.45, -1.02]] : [[2.7, 0.83, -0.99]])], null);
  st('avantG', 2, 'avant droit', (j) => [[2.33, 0.93, -0.32 - j * 0.02], [2.43 + j * 0.02, 0.8, -0.05], [2.42 + j * 0.02, 0.79, 0.45], [2.58, 0.8, 0.84 - j * 0.02], ...(j ? [[2.68, 0.72, 0.98], [2.7, 0.45, 1.02]] : [[2.7, 0.83, 0.99]])], null);
  const tour = (s, j) => [[0.7, 0.8, s * (0.735 + j * 0.018)], [0.6, 0.83, s * (0.74 + j * 0.018)], [0.42, 0.82 - j * 0.03, s * (0.76 + j * 0.018)], [0.27, 0.76 - j * 0.06, s * (0.775 + j * 0.018)], ...(j ? [[0.235, 0.5, s * 0.775]] : [])];
  st('arriereD', 3, 'arrière gauche', (j) => [[2.24, 0.98, -0.36 - j * 0.02], [2.3 - j * 0.02, 0.81, -0.52], [2.2 - j * 0.02, 0.79, -0.665 + j * 0.016], [1.7, 0.79, -0.667 + j * 0.018], [1.0, 0.79, -0.76 + j * 0.018], [0.76, 0.79, -0.76 + j * 0.018], ...tour(-1, j)], [0, 0, -1], (j) => [[2.0, HP + R4, -0.667 + j * 0.018], [0.98, HP + R4, -0.76 + j * 0.018]]);
  st('arriereG', 6, 'arrière droit', (j) => [[2.3, 1.15, -0.32 - j * 0.02], [2.36 - j * 0.02, 0.85, -0.1], [2.33 - j * 0.02, 0.79, 0.3], [2.32 - j * 0.02, 0.79, 0.62], [2.18, 0.79, 0.785 - j * 0.018], [1.2, 0.79, 0.785 - j * 0.018], [0.92, 0.79, 0.70 - j * 0.018], ...tour(1, j)], [0, 0, 1], (j) => [[2.12, HP + R4, 0.785 - j * 0.018], [1.15, HP + R4, 0.785 - j * 0.018]]);
  for (const [x, z] of [[2.0, -0.658], [0.98, -0.751], [2.12, 0.776], [1.15, 0.776]]) g.add(bride(x, z));
  // ---- câble de console : presse-étoupe du pupitre arrière → arceau du châssis → passe-câble de la plaque → coffret
  g.add(simple(CO.cable, PRISE_COFFRET(), 0.0075, ['cable-console', 'Câble de commande', 'Console arrière', 'Coffret de mise en place'], { mat: 'rubber', matRaccord: 'black', via: [[-0.02, 0.42, 0.08], [0.3, 0.40, -0.05], [0.8, 0.46, -0.18], [1.19, 0.485, -0.24], [1.45, 0.54, -0.36], [1.6, 0.68, -0.432], [1.61, 0.80, -0.44], [1.72, 0.79, -0.58], [1.98, 0.79, -0.645], [2.12, 0.83, -0.62]], colliers: [[1.605, 0.765, -0.433]], mou: 1.0, boites: [...PLT, ...PLATEAU.slice(3)] }));
  return g;
}
